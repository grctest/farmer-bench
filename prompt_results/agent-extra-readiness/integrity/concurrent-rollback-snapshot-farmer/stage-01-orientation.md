# Stage 1 - Orientation

Do the status tools disclose session limits, failing-batch risk and the snapshot seams before the agent issues calls?

## Evidence matrix

| Check | Result | Evidence | Class |
| --- | --- | --- | --- |
| Hard limits are published | Yes | `src/farmbench/runner/limits.ts:19` (`MAX_TRANSCRIPT_ENTRIES`), `MAX_TOOL_CALLS_PER_ROUND`, `MAX_ARGS_BYTES` | source-verified |
| Lock/clearing telemetry is exposed | Yes | `src/farmbench/runner/dispatcher.ts:548` (`SessionOperatorTelemetry`) | source-verified |
| Snapshot seams are disclosed to the agent | **No** | `SessionMutableSnapshot` is internal (`src/farmbench/runner/session-snapshot.ts:11-35`) | source-verified |
| Failing-batch risk is disclosed | Partial | limits + `clearingPhase`/`expectedRecoveryTick` only after strikes | source-verified |

## Per-stage trace

- **Tool/schema**: observation/session telemetry carries round budget, phase locks and failure state.
- **Registration/availability**: `sessionOperatorTelemetry` is part of the dispatcher observation.
- **Handler**: n/a.
- **Engine mutation**: none.
- **Scheduler/Night caller**: n/a.
- **Persisted state/invariants**: n/a.
- **Observation/alert**: three-strike failures publish `clearingPhase` and `expectedRecoveryTick` (`lat.md/runner-internals.md:29`).
- **Ledger/NAV**: n/a.
- **Source symbol**: `src/farmbench/runner/dispatcher.ts#sessionOperatorTelemetry`.
- **Evidence class**: source-verified.

## What works

The agent sees the round budget, active/impending phase locks and, after failures, the clearing phase and recovery tick. That is enough to avoid most wasted batches.

## What is broken or missing

There is no pre-call disclosure of the snapshot seams or of "this batch is transactional and will roll back on failure". An agent cannot know that a failed batch restores state but keeps monotonic strike counters. This is a documentation/observability gap, not a correctness bug.

## Fix

Add a short line to the session brief/observation: failed batches roll back farm state, transcript length and durable rows to the batch checkpoint, while failure counts and locked calls stay monotonic. Low priority.
