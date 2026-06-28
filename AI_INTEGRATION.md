# G-Production ↔ ACE-Step AI integration

The studio can export the current project (MIDI + audio per region) and hand it to
the AI engineer's ACE-Step watcher, then read the result back. Communication is via
the filesystem folder `workspace/orkspace/` that the watcher polls.

```
Browser (G-Production studio)
   │  POST /api/ai/request?id=<id>          (vite dev endpoint)
   ▼
workspace/orkspace/requests/<id>.json       (written atomically)
   │  watch_json_requests.py picks it up, runs ACE-Step
   ▼
workspace/orkspace/responses/<id>.response.json   (or .error.json)
   ▲  GET /api/ai/response?id=<id>
   │
Browser shows status / result
```

## Request format (what G-Production writes)

Matches the watcher's contract (`run/request_io.py`, `run/processor.py`):

```jsonc
{
  "id": "ai-1716840000000",
  "text": "make the drop more energetic",   // omit/null => state-only update, no generation
  "update_for": "spotify" | "tiktok" | null,
  "music": {
    "midi": [{ "id": "<region uuid>", "startSeconds", "startPPQN", "durationPPQN",
               "label", "mute", "mime": "audio/midi", "data": "<base64 .mid>" }],
    "wav":  [{ "id": "<region uuid>", ... , "mime": "audio/wav", "data": "<base64 .wav>" }]
  }
}
```

- Each media item's `id` is the **region UUID** and is stable across edits, so the
  watcher merges returned edits back into `state/full_song.json` by id (it already
  diffs server-side — send the full song first, then only changed pieces later).
- The request file is written `*.tmp` then renamed, so the watcher never reads a
  half-written file (the earlier `Expecting value: line 1 column 1` failure).

## Run the AI watcher

1. Install the model deps (one time), inside `workspace/orkspace`:
   ```bash
   pip install -r run/requirements-worker.txt
   pip install -r ace_step/requirements.txt
   # optional, better MIDI handling: pip install pretty_midi mido basic-pitch
   ```
   Make sure the model checkpoints are in `workspace/orkspace/ace_step/checkpoints`.

2. Start the watcher (needs an NVIDIA GPU for `--device cuda`; use `--device cpu` to test):
   ```bash
   npm run ai:watch
   # = cd workspace/orkspace && python watch_json_requests.py \
   #     --device cuda --source-root ace_step --checkpoints-dir ace_step/checkpoints
   ```

3. Start the app (`npm run dev:studio`), open a project, click **AI** in the header,
   type a prompt, optionally pick a platform, and **Send to AI**.

The dev endpoints live in `packages/app/studio/vite.config.ts` (the `ai-bridge`
plugin). The browser-side export lives in `packages/app/studio/src/service/ai/`
and the dialog in `packages/app/studio/src/ui/ai/AiDialog.tsx`.
