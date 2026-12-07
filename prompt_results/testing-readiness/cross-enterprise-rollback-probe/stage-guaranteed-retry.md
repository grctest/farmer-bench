# Stage: guaranteed retry

## Evidence matrix

| Axis | Evidence |
| --- | --- |
| Tool/schema | `invokeBatch` accepts a fresh `callId` per call; idempotency key is `idempotencyKey(snapshot, name, args, callId)` (`dispatcher.ts:1701-1705`, `1757-1766`). |
| Registration/availability | Same exported entry point; no special retry tool. |
| Handler | Retry re-runs the handler from the restored state. |
| Engine mutation | Restored state is the exact pre-batch object, so the handler sees the same inputs. |
| Scheduler/Night caller | Deterministic engine + seed means the same call sequence replays identically. |
| Persisted state/invariants | Store prefix is truncated, watermarks reset, so retry commits against a clean prefix. |
| Observation/alert | A retry either returns `ok:true` results or a specific rejected code; the failed batch left only `VALIDATION_ERROR` rollback envelopes. |
| Ledger/NAV | Retry ledger inserts converge because rows are content-addressed. |
| Source symbol | `src/farmbench/runner/dispatcher.ts#invokeBatch`; `src/farmbench/persistence/snapshot-storage.ts#persistLedgerAndEvents`. |
| Evidence class | source-verified |

## Trace

1. On rollback, `session.idempotency` is the pre-batch copy, so a fresh-key retry is not
   short-circuited by a cached failure envelope (`session-snapshot.ts:135`).
2. The restored `roundsUsed` plus the post-restore charge bounds retries by the phase
   round budget (`dispatcher.ts:1729-1735`); eventually `ROUND_BUDGET_EXHAUSTED` is the
   specific rejection.
3. A retry that succeeds completes each call once; a retry that fails rolls back again
   with no additional side effects beyond another charged round.

## Verdict

Stage satisfied: retry either completes once or is rejected with a specific code
(`ROUND_BUDGET_EXHAUSTED` / the underlying tool code), never with duplicated side effects.
