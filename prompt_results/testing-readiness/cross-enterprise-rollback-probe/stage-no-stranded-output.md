# Stage: no stranded output (no unbacked lot, dangling work order, half-written payable)

## Evidence matrix

| Axis | Evidence |
| --- | --- |
| Tool/schema | Engine state is immutable: handlers return a new state, never mutate in place (`lat.md/design-decisions.md#Immutable state`; `dispatcher.ts:1536`). |
| Registration/availability | Rollback runs on every failed multi-call batch (`dispatcher.ts:1717-1740`). |
| Handler | A handler that creates a lot/cash/receivable returns a new state; the failed call returns rejected. |
| Engine mutation | `session.run = snapshot.run` discards the whole new state graph (`session-snapshot.ts:106`). |
| Scheduler/Night caller | Work orders queued by an earlier call live in state and are discarded with it. |
| Persisted state/invariants | Durable task/memory/grid rows past the checkpoint are deleted (`run-store.ts:1084-1111`). |
| Observation/alert | Rolled-back envelopes report `rolledBack:true`. |
| Ledger/NAV | Ledger rows are retained but content-addressed; `posting_watermark`/`event_watermark` reset to 0 so the next commit rescans and converges idempotently (`run-store.ts:1102-1113`). |
| Source symbol | `src/farmbench/runner/session-snapshot.ts#restoreSessionMutable`; `src/farmbench/persistence/run-store.ts#truncateRunAfterImpl`. |
| Evidence class | source-verified |

## Trace

1. Any lot/cash/receivable created by a handler is part of the returned `state`, assigned
   into `session.run` only on success.
2. On failure the reference is reverted, so the created graph is unreachable.
3. Work orders and payables are entries in the same state graph and are discarded with it.
4. The store truncation removes derived rows so the database prefix agrees with memory
   (`lat.md/persistence.md#Run store`).

## Verdict

Stage satisfied. No unbacked lot, dangling work order or half-written payable survives the
failed batch; ledger rows that remain are content-addressed and re-converge on retry.
