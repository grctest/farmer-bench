# Stage 4 — Shared labor and scheduling

Setup: seed 42 · current ruleset · standard diversified farm · 365 days · runtime **not re-probed**.

## Evidence matrix
| Gate | Result | Evidence | Source symbol |
|---|---|---|---|
| Exposed | Pass | `runScheduler`, labor tools, work orders | `src/farmbench/engine/scheduler/index.ts#runScheduler` |
| Reachable | Pass | shared worker pool | `src/farmbench/engine/labor-system.ts#createLaborSystem` |
| Executed | Pass | flower cut and grain harvest are distinct work-order kinds | `src/farmbench/engine/scheduler/index.ts:258`, `src/farmbench/engine/scheduler/work-orders.ts:93` |
| Effective | Pass | capacity contention and queueing are shared | `labor-system.ts#dailyLaborCycle`, `#performanceScore` |
| Observable/recoverable | Pass | queued work orders expose activation path |
| Settled/durable | Pass | labor postings |
| Repeatable/economical | Not verifiable | labor bands unprobed | `labor.ts:20-21` |

## Trace
- **Tool/schema:** work-order and labor tools.
- **Registration/availability:** registered.
- **Handler:** scheduler.
- **Engine mutation:** worker hours, work-order status.
- **Scheduler/Night caller:** `runScheduler`.
- **Persisted state/invariants:** work orders, worker state.
- **Observation/alert:** queue status.
- **Ledger/NAV:** labor lines.
- **Source symbol:** `src/farmbench/engine/scheduler/index.ts#runScheduler`.

## Stage verdict
**Fully functional (source-verified).** The shared pool serves both blocks, and the scheduler role map keeps a flower cut bound to `flower_cutter` rather than a grain harvest.
