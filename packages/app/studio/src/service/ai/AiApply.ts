import {byte, isDefined, Optional, quantizeCeil, unitValue, UUID} from "@opendaw/lib-std"
import {BoxEditing} from "@opendaw/lib-box"
import {PPQN, ppqn} from "@opendaw/lib-dsp"
import {ControlType, MidiFile} from "@opendaw/lib-midi"
import {NoteEventBox, NoteEventCollectionBox, NoteRegionBox, TrackBox} from "@opendaw/studio-boxes"
import {AudioUnitBoxAdapter, ColorCodes, TrackType} from "@opendaw/studio-adapters"
import {AudioContentFactory, AudioFileBoxFactory, Project, Workers} from "@opendaw/studio-core"
import {StudioService} from "@/service/StudioService"

// Applies an AI-returned MIDI variation onto a NEW note track in the same audio
// unit as the original clip. Wrapped in a modification process so the caller can
// accept (approve) or reject (revert) — the change is live on the timeline meanwhile.

export type PendingApply = { approve: () => void, revert: () => void }

export type AiVariation = { id: string, label: string, version: number, mime: string, data: string }
export type AiVariations = { kind: "midi" | "audio", items: ReadonlyArray<AiVariation> }

type RegionContext = { audioUnit: AudioUnitBoxAdapter, position: ppqn, label: string }
type Note = { position: ppqn, duration: ppqn, pitch: byte, velocity: unitValue }

export const base64ToArrayBuffer = (base64: string): ArrayBuffer => {
    const binary = atob(base64)
    const bytes = new Uint8Array(binary.length)
    for (let index = 0; index < binary.length; index++) {bytes[index] = binary.charCodeAt(index)}
    return bytes.buffer
}

const asRecord = (value: unknown): Optional<Record<string, unknown>> =>
    isDefined(value) && typeof value === "object" ? value as Record<string, unknown> : undefined

const readItems = (raw: unknown): ReadonlyArray<AiVariation> => {
    if (!Array.isArray(raw)) {return []}
    const items: Array<AiVariation> = []
    raw.forEach((entry, index) => {
        const record = asRecord(entry)
        if (!isDefined(record)) {return}
        const {id, data, mime, label, version} = record
        if (typeof id === "string" && typeof data === "string" && typeof mime === "string") {
            items.push({
                id, data, mime,
                label: typeof label === "string" ? label : "clip",
                version: typeof version === "number" ? version : index + 1
            })
        }
    })
    return items
}

// The watcher response is { music: { midi | audio: [ {id,label,version,mime,data} x3 ] } }.
export const extractVariations = (response: unknown): Optional<AiVariations> => {
    const music = asRecord(asRecord(response)?.music)
    if (!isDefined(music)) {return undefined}
    const midi = readItems(music.midi)
    if (midi.length > 0) {return {kind: "midi", items: midi}}
    const audio = readItems(music.audio)
    if (audio.length > 0) {return {kind: "audio", items: audio}}
    return undefined
}

export const findRegionContext = (service: StudioService, id: string): Optional<RegionContext> => {
    for (const audioUnit of service.project.rootBoxAdapter.audioUnits.adapters()) {
        for (const track of audioUnit.tracks.collection.adapters()) {
            for (const region of track.regions.collection.asArray()) {
                if (UUID.toString(region.uuid) === id) {
                    return {audioUnit, position: region.position, label: region.label}
                }
            }
        }
    }
    return undefined
}

const decodeMidi = (buffer: ArrayBuffer): { notes: ReadonlyArray<Note>, duration: ppqn } => {
    const format = MidiFile.decoder(buffer).decode()
    const notes: Array<Note> = []
    let duration = 0 | 0
    for (const midiTrack of format.tracks) {
        for (const [, midiEvents] of midiTrack.controlEvents) {
            if (midiEvents.every(event => event.type !== ControlType.NOTE_ON && event.type !== ControlType.NOTE_OFF)) {continue}
            const open = new Map<byte, { position: ppqn, note: byte, velocity: unitValue }>()
            for (const midiEvent of midiEvents) {
                const position = PPQN.fromSignature(midiEvent.ticks / format.timeDivision, 4) | 0
                midiEvent.accept({
                    noteOn: (note: byte, velocity: number) => open.set(note, {position, note, velocity}),
                    noteOff: (note: byte) => {
                        const data = open.get(note)
                        open.delete(note)
                        if (!isDefined(data)) {return}
                        notes.push({position: data.position, duration: position - data.position, pitch: data.note, velocity: data.velocity})
                        duration = Math.max(duration, position)
                    }
                })
            }
        }
    }
    return {notes, duration: quantizeCeil(duration, PPQN.Bar)}
}

export const applyMidiVariation = (service: StudioService,
                                   context: RegionContext,
                                   buffer: ArrayBuffer,
                                   label: string): PendingApply => {
    const project: Project = service.project
    const {boxGraph} = project
    const {notes, duration} = decodeMidi(buffer)
    const regionDuration = Math.max(duration, PPQN.Bar)
    const boxEditing = project.editing as BoxEditing
    const process = boxEditing.beginModification()
    const trackBox = TrackBox.create(boxGraph, UUID.generate(), box => {
        box.type.setValue(TrackType.Notes)
        box.tracks.refer(context.audioUnit.box.tracks)
        box.index.setValue(context.audioUnit.tracks.collection.adapters().length)
        box.target.refer(context.audioUnit.box)
    })
    const collection = NoteEventCollectionBox.create(boxGraph, UUID.generate())
    notes.forEach(({position, duration: noteDuration, pitch, velocity}) => {
        NoteEventBox.create(boxGraph, UUID.generate(), box => {
            box.position.setValue(position)
            box.duration.setValue(noteDuration)
            box.pitch.setValue(pitch)
            box.velocity.setValue(velocity)
            box.events.refer(collection.events)
        })
    })
    NoteRegionBox.create(boxGraph, UUID.generate(), box => {
        box.position.setValue(context.position)
        box.duration.setValue(regionDuration)
        box.loopDuration.setValue(regionDuration)
        box.events.refer(collection.owners)
        box.hue.setValue(ColorCodes.forTrackType(TrackType.Notes))
        box.label.setValue(label)
        box.regions.refer(trackBox.regions)
    })
    return {approve: () => process.approve(), revert: () => process.revert()}
}

const mimeToName = (mime: string, label: string): string => {
    const extension = mime.includes("mp3") || mime.includes("mpeg") ? "mp3"
        : mime.includes("flac") ? "flac" : mime.includes("ogg") ? "ogg" : "wav"
    return `${label}.${extension}`
}

// Imports the AI-returned audio bytes as a sample (async, out of band) and then
// creates an AudioRegion on a NEW audio track inside the original region's audio
// unit, wrapped so the caller can accept (approve) / reject (revert).
export const applyAudioVariation = async (service: StudioService,
                                          context: RegionContext,
                                          buffer: ArrayBuffer,
                                          mime: string,
                                          label: string): Promise<PendingApply> => {
    const project: Project = service.project
    const {boxGraph} = project
    const name = mimeToName(mime, context.label)
    const sample = await service.sampleService.importFile({name, arrayBuffer: buffer})
    const uuid = UUID.parse(sample.uuid)
    project.trackUserCreatedSample(uuid)
    const audioData = await service.sampleManager.getAudioData(uuid)
    const audioFileBoxFactory = await AudioFileBoxFactory
        .createModifier(Workers.Transients, boxGraph, audioData, uuid, name)
    const boxEditing = project.editing as BoxEditing
    const process = boxEditing.beginModification()
    const trackBox = project.api.createAudioTrack(context.audioUnit.box)
    const audioFileBox = audioFileBoxFactory()
    const region = AudioContentFactory.createNotStretchedRegion({
        boxGraph,
        targetTrack: trackBox,
        audioFileBox,
        sample,
        position: context.position
    })
    region.label.setValue(label)
    return {approve: () => process.approve(), revert: () => process.revert()}
}
