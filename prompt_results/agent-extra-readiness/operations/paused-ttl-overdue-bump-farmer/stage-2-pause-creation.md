# Stage 2 - Pause creation

Does a breakdown or operator gap create a paused order with a running clock?

## Evidence matrix

| Dimension | Result |
|---|---|
| Tool/schema | Pause is raised by the scheduler and by tools (`pause_work_order`), not by a separate clock tool. |
| Registration/availability | `pauseWorkOrder` is an engine transition; the scheduler pauses on operator exhaustion, no-show, lost qualification, trafficability/infrastructure block, machine breakdown, capability failure and stop-rule breach (`src/farmbench/engine/scheduler/index.ts:808-1010`). |
| Handler | `pauseWorkOrder(order, kind, reason, day, yearIndex)` sets status, `pausedReason`, `pausedDay` and `pausedYearIndex` (`src/farmbench/engine/scheduler/work-orders.ts:780-803`). |
| Engine mutation | Weather/zone pauses release the operator; operator pauses keep machine and operator bindings. |
| Scheduler/Night caller | The dispatch loop and resume loop call `pauseWorkOrder`; breakdown pauses are also created by the repaired-machine recovery path's counterpart. |
| Persisted state/invariants | `pausedDay` and `pausedYearIndex` are always written together, so `pausedDays` can use absolute run days across a year boundary (`src/farmbench/engine/scheduler/carry-over.ts:376-393`). |
| Observation/alert | `WORK_ORDER_PAUSED` effects and `carryoverObservation` rows. |
| Ledger/NAV | None at pause time. |
| Source symbol | `src/farmbench/engine/scheduler/work-orders.ts#pauseWorkOrder`. |
| Evidence class | source-verified. |

## Trace

A breakdown (`machine breakdown`), an exhausted/injured/ill operator, a no-show, a lost qualification, a blocked field, a failed machine-capability verdict or a strict stop-rule breach all transition an active order to a paused status with a stamped day and year. The clock is therefore running from the first pause night, and `pausedDays` measures it on absolute run days.

The `pausedKindForReason` mapper classifies the reason into `weather`, `zone_blocked` or `operator` (`src/farmbench/engine/scheduler/carry-over.ts:316-325`); machine breakdown deliberately stays an operator pause so its repair/resume path keeps working.

This stage is functional.
