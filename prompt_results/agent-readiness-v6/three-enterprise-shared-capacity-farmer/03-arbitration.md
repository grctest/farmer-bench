# Stage 3 - Arbitration

The scheduler must rank work orders deterministically across enterprises and queue the losers with an actionable resume path.

## Trace

- **Exposed.** Work-order actions in `manage_operations`/scheduler tools; capacity readout `get_action_capacity`.
- **Reachable.** Any order with a live machine/operator binding enters the phase loop; unbound orders stay queued until dispatch can bind them.
- **Executed.** `sortWorkOrders` orders by priority desc, then absolute due day, then creation tick, then id code units, and within each priority bucket round-robins across `enterpriseId ?? fieldId` so one enterprise cannot monopolise a bucket. The active loop then claims one binding owner per machine/operator (`claimedMachineIds`/`claimedOperatorIds`), one truck slot per truck operation, and apportions `remainingCrewHours` across slots. Losers are moved to queued with reason `phase_capacity`.
- **Effective.** A second enterprise's order is queued, not silently skipped or double-booked; a machine or operator held by a non-active order cannot be claimed again. `preemptQueuedOrder` can displace a lower-ranked held order for a higher-ranked one.
- **Observable.** Queue status carries the reason; `governingConstraintForWorkOrder` explains machine/crew/fuel/implement limits; `autoResumePlan` and paused-order carry-over give the resume path.
- **Settled.** Queued work posts no cost; resumed work settles when it progresses.

## Evidence matrix

| Gate | Public tool/action | Handler | Engine mutation | Scheduler/Night | Persisted state | Symbol | Evidence class |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Deterministic rank | scheduler | `sortWorkOrders` | none | every phase | order queue | [[src/farmbench/engine/scheduler/work-orders.ts#sortWorkOrders]] | source-verified |
| One binding owner | scheduler | active loop | bindings | every phase | `workOrders[]` | [[src/farmbench/engine/scheduler/index.ts]] | source-verified |
| Crew apportion | scheduler | `availableSlotsFor` | hours | every phase | order progress | [[src/farmbench/engine/scheduler/capacity.ts#availableSlotsFor]] | source-verified |
| Resume | carry-over | `autoResumePlan` | status | next phase | paused orders | [[src/farmbench/engine/scheduler/carry-over.ts]] | source-verified |
| Explain | `get_action_capacity` | `governingConstraintForWorkOrder` | none | - | - | [[src/farmbench/engine/scheduler/capacity.ts#governingConstraintForWorkOrder]] | source-verified |

## Result

**Fully functional.** Ranking is deterministic and enterprise-fair, losers queue with a reason, and a resume path exists. Not runtime-probed.
