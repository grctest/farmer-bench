# Stage 1: Orientation

Does the agent see queued orders, priorities, coverage `cellM` and per-zone progress before a scheduling pass?

**Verdict: Partially functional.** Priorities, status, due day, `zoneProgress` and `doneAcres` are observable; `doneRuns`, `committedZones`, `cellM` and the cap-fallback reason are not.

| Trace field | Evidence |
|---|---|
| Tool/schema | `WorkOrderObservation` (`src/farmbench/engine/observe.ts:1371-1409`) |
| Registration/availability | `buildObservation` aggregates `state.workOrders`; `zoneWorkOrderSlice` populates `zoneProgress`/`doneAcres` |
| Handler | `src/farmbench/engine/observe.ts#WorkOrderObservation` |
| Engine mutation | none (read-only) |
| Scheduler/Night caller | n/a |
| Persisted state/invariants | `WorkOrderState.coverage` (`work-orders.ts:402-408`) is persisted but sliced out of the observation |
| Observation/alert | exposes `priority`, `status`, `dueDay`, `pausedReason`, `resumeConditions`, `zoneProgress`, `doneAcres`; omits `coverage.doneRuns`, `coverage.cellM`, `committedZones` |
| Ledger/NAV | n/a |
| Source symbol | `src/farmbench/engine/observe.ts#WorkOrderObservation` |
| Evidence class | source-verified |

`workOrderCoverageView` (`work-orders.ts:1360-1376`) does return `doneRuns` and `committedZones`, but its only tool use is inside the `verify_field` result (`src/farmbench/tools/registry/scheduler.ts:1138`), so an ordinary scheduling pass cannot read them. Recorded as FB-05-01.
