# Stage: mint observed (the test is not vacuous)

## Evidence matrix

| Axis | Evidence |
| --- | --- |
| Tool/schema | Batch entry `invokeBatch(session, calls)` accepts up to `MAX_TOOL_CALLS_PER_ROUND` (12) calls (`src/farmbench/runner/dispatcher.ts:1655-1668`; `runner/limits.ts`). |
| Registration/availability | `invokeBatch` is exported and used by `runner/play.ts:226`; each call is dispatched through `invokeToolInternal`. |
| Handler | `invokeToolInternal` runs the handler and, on success, records a transcript entry and stores the envelope in `session.idempotency` (`dispatcher.ts:976-984`). |
| Engine mutation | A successful first call replaces `session.run` with `nextRun` after `assertStateInvariants` (`dispatcher.ts:1518-1588`). State objects are immutable (spread into new objects), so the snapshot's `run` reference stays the pre-batch value. |
| Scheduler/Night caller | Same tool path as a single call; no separate batch engine. |
| Persisted state/invariants | Durable writes made by the first call are after the snapshot checkpoint (`session-snapshot.ts:93-98`). |
| Observation/alert | Successful envelopes carry `stateHash`/`navCents` metadata (`withCurrentRoundMetadata`, `dispatcher.ts:1767-1770`). |
| Ledger/NAV | Posting rows are content-addressed; the pre-batch checkpoint is captured before any call. |
| Source symbol | `src/farmbench/runner/dispatcher.ts#invokeBatch`; `src/farmbench/runner/session-snapshot.ts#snapshotSessionMutable`. |
| Evidence class | source-verified |

## Trace

1. `const snapshot = snapshotSessionMutable(session)` runs before the loop
   (`dispatcher.ts:1698`), so the first enterprise's mint is provably after the snapshot.
2. `preCached` is computed from `snapshot.idempotency` (`dispatcher.ts:1701-1706`).
3. The loop dispatches each call; on success the idempotency entry is written to the live
   map (`invokeToolInternal`, `dispatcher.ts:983`).
4. The injected failure happens on a later call, so the earlier mint is real.

## Verdict

Stage satisfied. The snapshot is taken before the first call, so any state, lot, cash or
receivable the first handler creates exists at the moment of failure and is therefore a
real target for rollback.
