# Stage 3 - Performance night

Does `advanceWorkerPerformanceNight` run in its fixed position after delegation?

## Evidence matrix

| Dimension | Result |
|---|---|
| Tool/schema | Night engine pass; `get_worker_performance` readout. |
| Registration/availability | `src/farmbench/engine/worker-performance.ts:232-293`; called from `runNightDomainPasses` after delegation (`src/farmbench/engine/labor-system.ts:495-497`). |
| Handler | Scores each finished task once (guarded by `lastScoredTaskId`), EWMA-updates performance, counts completed/rework/incident, then folds reviewable haul loads. |
| Engine mutation | Worker seam performance fields. |
| Scheduler/Night caller | `runNightDomainPasses`, invoked at `src/farmbench/engine/labor-system.ts:1135` - i.e. after `settleWorkerPay` at `931`. |
| Persisted state/invariants | `lastScoredTaskId` makes replay idempotent. |
| Observation/alert | Performance score/tier in status output. |
| Ledger/NAV | None directly. |
| Source symbol | `src/farmbench/engine/worker-performance.ts#advanceWorkerPerformanceNight`. |
| Evidence class | source-verified. |

## Trace

It runs after delegation, so tonight's failed/verified tasks are scored. It also runs after payroll settlement in the same Night, so the updated score cannot affect tonight's pay - it affects retention, satisfaction and next-night decisions. That is a one-night lag, not a correctness break for withholding. It is finding F16-2 (Low) because the prompt's "fixed position" is not the delegation -> performance -> payroll order one would expect.

This stage is partially functional.
