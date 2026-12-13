# Stage 5 - Work-order interaction

Setup: seed 1, `realism_v1`, detail `individual`, opening `standard`,
horizon 365 days. Runtime not re-probed.

Competing work: `plant_field`, `harvest_field`, forage cut/bale, livestock
chores.

## Evidence matrix

| Gate | Result | Detail | Source symbol | Evidence |
| --- | --- | --- | --- | --- |
| Exposed | Pass | scheduler tools registered once (`start_work_order`, `activate_work_order`, `pause_work_order`, `resume_work_order`, `cancel_work_order`, `set_resume_conditions`, `get_work_order_resume`) | `src/farmbench/tools/registry/scheduler.ts` |
| Reachable | Pass | activation binds a machine and a qualified operator, runs the capability verdict and the fuel pre-flight | `tools/registry-work-order-activation.ts:130-1000`; `engine/scheduler/machine-capability.ts#machineCapabilityVerdict` | source-verified |
| Effective | Pass | one shared capacity pool: crew hours and machine hours are drawn per phase by every domain's order | `engine/scheduler/capacity.ts#capacityResourcesForState`; `engine/scheduler/index.ts#runScheduler` | source-verified |
| Priority | Pass | orders are sorted deterministically by urgency (priority, due day, creation tick, id) | `engine/scheduler/work-orders.ts#sortWorkOrders` (1512-...) |
| Preemption | Pass | weather/operator/zone-blocked pauses release the right bindings and keep done coverage; resume re-validates | `engine/scheduler/work-orders.ts#pauseWorkOrder`, `#resumeWorkOrder` | source-verified |
| Carry-over | Pass | paused orders auto-resume only when gates pass; 21-day cap cancels with a priced sunk cost; operator pauses never auto-resume | `engine/scheduler/carry-over.ts:96-106,665-800` |
| Overdue auto-cancel | Pass | `applyResumeCancel` cancels and books sunk cost once | `carry-over.ts#applyResumeCancel` | source-verified |
| No silent loss | Pass | cancelling a work order does not cancel the standing crop or the pond; the agent sees the cancelled order and can rebook | `engine/scheduler/work-orders.ts#cancelWorkOrder` | source-verified |
| Observable | Pass | `get_work_order_resume`, `get_work_order_status` and paused-order notices disclose state and enabling tools | `scheduler.ts:1161-1232`; `observe-alerts.ts#NOTICE_TOOL_BY_CODE` | source-verified |

## Notes

- Both enterprises compete for the same crew hours and machines, and the
  scheduler resolves that contention deterministically rather than by domain.
- Nothing was executed.
