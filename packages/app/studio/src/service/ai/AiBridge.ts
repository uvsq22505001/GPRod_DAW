import {AiExportJson} from "@/service/ai/AiExport"

// Talks to the Vite dev endpoints (see vite.config.ts "ai-bridge" plugin):
// POST /api/ai/request drops the export JSON into the ACE watcher folder, then
// GET /api/ai/response polls until the watcher writes a result (or an error).

export type AiResponseStatus =
    | { status: "done", response: unknown }
    | { status: "error", error: string }
    | { status: "processing" }

const POLL_INTERVAL_MS = 2000
const POLL_TIMEOUT_MS = 15 * 60 * 1000

const sleep = (ms: number): Promise<void> => new Promise(resolve => setTimeout(resolve, ms))

export const runAiRequest = async (json: AiExportJson,
                                   onStatus: (message: string) => void): Promise<AiResponseStatus> => {
    onStatus("Submitting to the AI engine…")
    const submit = await fetch(`/api/ai/request?id=${encodeURIComponent(json.id)}`, {
        method: "POST",
        headers: {"Content-Type": "application/json"},
        body: JSON.stringify(json)
    })
    if (!submit.ok) {return {status: "error", error: `Bridge error (${submit.status})`}}
    onStatus("Waiting for the AI model to respond…")
    const deadline = Date.now() + POLL_TIMEOUT_MS
    while (Date.now() < deadline) {
        await sleep(POLL_INTERVAL_MS)
        const poll = await fetch(`/api/ai/response?id=${encodeURIComponent(json.id)}`)
        if (!poll.ok) {return {status: "error", error: `Bridge error (${poll.status})`}}
        const result = await poll.json() as AiResponseStatus
        if (result.status !== "processing") {return result}
    }
    return {status: "processing"}
}
