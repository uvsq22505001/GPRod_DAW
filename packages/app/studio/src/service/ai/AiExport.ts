import {Optional, UUID} from "@opendaw/lib-std"
import {PPQN, WavFile} from "@opendaw/lib-dsp"
import {StudioService} from "@/service/StudioService"
import {SmfWriter} from "@/service/ai/SmfWriter"

// Builds the JSON the AI watcher (workspace/orkspace/watch_json_requests.py) expects:
// { id, text, update_for, music: { midi: [...], wav: [...] } }. Each media item has a
// stable id (the region UUID) so the Python side can merge edits back by id.

export type AiMediaItem = {
    id: string
    startSeconds: number
    startPPQN: number
    durationPPQN: number
    label: string
    mute: boolean
    mime: string
    text: Optional<string>
    data: string
}

export type AiExportJson = {
    id: string
    text: Optional<string>
    update_for: Optional<string>
    music: { midi: ReadonlyArray<AiMediaItem>, wav: ReadonlyArray<AiMediaItem> }
}

export type AiExportOptions = { text: Optional<string>, updateFor: Optional<string> }

const bytesToBase64 = (bytes: Uint8Array): string => {
    let binary = ""
    const chunk = 0x8000
    for (let offset = 0; offset < bytes.length; offset += chunk) {
        binary += String.fromCharCode(...bytes.subarray(offset, offset + chunk))
    }
    return btoa(binary)
}

export const collectAiExport = async (service: StudioService,
                                      {text, updateFor}: AiExportOptions): Promise<AiExportJson> => {
    const project = service.project
    const tempoMap = project.tempoMap
    const secondsPerQuarter = tempoMap.ppqnToSeconds(PPQN.Quarter)
    const bpm = secondsPerQuarter > 0 ? 60 / secondsPerQuarter : 120
    const midi: Array<AiMediaItem> = []
    const audioJobs: Array<Promise<AiMediaItem>> = []
    for (const audioUnit of project.rootBoxAdapter.audioUnits.adapters()) {
        for (const track of audioUnit.tracks.collection.adapters()) {
            for (const region of track.regions.collection.asArray()) {
                const base = {
                    id: UUID.toString(region.uuid),
                    startSeconds: tempoMap.ppqnToSeconds(region.position),
                    startPPQN: region.position,
                    durationPPQN: region.duration,
                    label: region.label,
                    mute: region.mute,
                    text
                }
                if (region.isNoteRegion()) {
                    const notes = region.optCollection
                        .mapOr(collection => collection.events.asArray()
                            .map(event => ({
                                position: event.position,
                                duration: event.duration,
                                pitch: event.pitch,
                                velocity: event.velocity
                            })), [])
                    const bytes = SmfWriter.encode(notes, bpm)
                    midi.push({...base, mime: "audio/midi", data: bytesToBase64(bytes)})
                } else if (region.isAudioRegion()) {
                    region.optFile.ifSome(file => audioJobs.push(file.audioData.then(audioData => ({
                        ...base,
                        mime: "audio/wav",
                        data: bytesToBase64(new Uint8Array(WavFile.encodeInts16(audioData)))
                    }))))
                }
            }
        }
    }
    const wav = await Promise.all(audioJobs)
    return {
        id: `ai-${Date.now()}`,
        text,
        update_for: updateFor,
        music: {midi, wav}
    }
}
