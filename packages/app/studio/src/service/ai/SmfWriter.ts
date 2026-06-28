import {int} from "@opendaw/lib-std"
import {PPQN} from "@opendaw/lib-dsp"

// Minimal Standard MIDI File (SMF type 0) encoder. openDAW stores note times in
// PPQN where one quarter note = PPQN.Quarter (960), so we emit the file with the
// same division and use note positions/durations directly as MIDI ticks.

export type SmfNote = {
    position: int   // ppqn, region-local
    duration: int   // ppqn
    pitch: int      // 0..127
    velocity: number // 0..1
}

type Event = { tick: int, bytes: ReadonlyArray<int> }

const writeVarLen = (value: int): ReadonlyArray<int> => {
    let buffer = value & 0x7f
    const bytes: Array<int> = []
    while ((value >>= 7) > 0) {
        buffer <<= 8
        buffer |= (value & 0x7f) | 0x80
    }
    while (true) {
        bytes.push(buffer & 0xff)
        if (buffer & 0x80) {buffer >>= 8} else {break}
    }
    return bytes
}

const clamp = (value: int, min: int, max: int): int => value < min ? min : value > max ? max : value

export namespace SmfWriter {
    export const encode = (notes: ReadonlyArray<SmfNote>, bpm: number): Uint8Array => {
        const division = PPQN.Quarter
        const events: Array<Event> = []
        const microsPerQuarter = Math.max(1, Math.round(60_000_000 / Math.max(1, bpm)))
        events.push({tick: 0, bytes: [0xff, 0x51, 0x03, (microsPerQuarter >> 16) & 0xff, (microsPerQuarter >> 8) & 0xff, microsPerQuarter & 0xff]})
        for (const note of notes) {
            const pitch = clamp(Math.round(note.pitch), 0, 127)
            const velocity = clamp(Math.round(clamp(note.velocity, 0, 1) * 127), 1, 127)
            const start = Math.max(0, Math.round(note.position))
            const end = start + Math.max(1, Math.round(note.duration))
            events.push({tick: start, bytes: [0x90, pitch, velocity]})
            events.push({tick: end, bytes: [0x80, pitch, 0]})
        }
        events.sort((left, right) => left.tick - right.tick || left.bytes[0] - right.bytes[0])
        const track: Array<int> = []
        let previousTick = 0
        for (const event of events) {
            track.push(...writeVarLen(event.tick - previousTick), ...event.bytes)
            previousTick = event.tick
        }
        track.push(...writeVarLen(0), 0xff, 0x2f, 0x00)
        const header = [
            0x4d, 0x54, 0x68, 0x64, 0x00, 0x00, 0x00, 0x06,
            0x00, 0x00, 0x00, 0x01,
            (division >> 8) & 0xff, division & 0xff
        ]
        const trackHeader = [
            0x4d, 0x54, 0x72, 0x6b,
            (track.length >>> 24) & 0xff, (track.length >>> 16) & 0xff, (track.length >>> 8) & 0xff, track.length & 0xff
        ]
        return Uint8Array.from([...header, ...trackHeader, ...track])
    }
}
