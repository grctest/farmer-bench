# Stage 1: Orientation

Does the agent see paused orders, their resume conditions and age in days?

**Verdict: Functional.**

| Trace field | Evidence |
|---|---|
| Tool/schema | `CarryoverObservation` (`observe.ts:2725-2748`); `WorkOrderObservation` (`observe.ts:1371-1409`) |
| Registration/availability | `carryoverObservation` filters paused/overdue orders and maps age |
| Handler | `src/farmbench/engine/observe.ts#carryoverObservation` |
| Engine mutation | none (read-only) |
| Scheduler/Night caller | n/a |
| Persisted state/invariants | reads `pausedDay`, `pausedYearIndex`, `machineId`, `dueDay`, `dueYearIndex` |
| Observation/alert | `pausedDays` via `pausedDays()` (`:2737`), `machineHoldRemainingDays = max(0, MACHINE_HOLD_DAYS - age)` (`:2742-2744`); work-order slice exposes `pausedReason`, `resumeConditions`, `stale` (`:1378-1390`) |
| Ledger/NAV | n/a |
| Source symbol | `src/farmbench/engine/observe.ts#carryoverObservation` |
| Evidence class | source-verified |

Age crosses year boundaries because `pausedDays` uses absolute run days when `currentYearIndex` is supplied (`carry-over.ts:376-393`). The observation also flags orders whose `dueYearIndex < yearIndex`.
