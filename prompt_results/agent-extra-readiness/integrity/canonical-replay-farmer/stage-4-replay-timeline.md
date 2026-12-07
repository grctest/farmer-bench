# Stage 4 - Replay timeline

Trace `buildFullReplayTimeline`; does it produce frames that reproduce the run exactly?

## Evidence matrix

| Gate | Status | Evidence class | Source |
| --- | --- | --- | --- |
| Exposed | Yes | source-verified | `runner/replay-cursor.ts:319` |
| Reachable | Yes | source-verified | exported runner helper |
| Executed | Not re-probed | - | runtime not re-probed |
| Effective | Partial | source-verified | merges recorded data, no state reproduction |
| Observable/recoverable | Yes | source-verified | chronological entries |

## Stage trace

- Tool/schema: replay CLI / runner.
- Registration/availability: `runner/replay-cursor.ts`.
- Handler: merges `buildRunTimeline(dayLogs, events)` with `transcriptToTimeline(transcript)` and sorts by tick/seq/id (`replay-cursor.ts:319-336`).
- Engine mutation: none; documented read-only, seed never exposed.
- Scheduler/Night caller: not applicable.
- Persisted state/invariants: consumes persisted day logs, events, transcript.
- Observation/alert: timeline entries only; no frame hash or verification field.
- Source symbol: `src/farmbench/runner/replay-cursor.ts#buildFullReplayTimeline`.
- Evidence class: source-verified.

## Assessment

It is a faithful *presentation* merge of recorded artifacts, not a state-reproducing replay: there is no per-frame state hash, no re-execution, and no binding to the sealed manifest. So "frames reproduce the run exactly" is not something this function checks - it assumes the persistence layer is correct. See FB10-M1.
