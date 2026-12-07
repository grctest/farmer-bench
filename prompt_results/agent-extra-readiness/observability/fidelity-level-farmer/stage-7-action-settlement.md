# Stage 7 - Action and settlement

Confirm an agent acting under any fidelity still settles against the same underlying state.

## Evidence matrix

| Check | Result | Source | Evidence class |
| --- | --- | --- | --- |
| Projection applied only to reads | Pass | `isReadOnlyTool` guard (`dispatcher-transcript.ts:69-70`) |
| Mutations bypass projection | Pass | same guard returns `data` for non-read tools |
| No state passed into projection | Pass | `observability.ts:185-188,342-351` |
| Dispatcher commits handler state | Pass | `invokeTool` commits the validated replacement state (`runner/dispatcher.ts:961-984`) |
| Idempotency caches final projected envelope | Note | `dispatcher.ts:983` caches the bounded/projected result per call hash | source-verified |

## Trace

- Fidelity changes only the bytes the agent sees: a mutation tool's result is not projected, and no projection function has access to `FarmState`, so it cannot alter what the dispatcher commits.
- Two agents given the same seed and the same action sequence therefore settle identically regardless of level; only their information differs.
- One nuance: the idempotency cache stores the *projected and bounded* envelope (`dispatcher.ts:983`). Replaying the identical call under the same session returns the same projection, which is consistent. A different fidelity level is a different session/run, not a replay.
- No defect found for settlement parity.
