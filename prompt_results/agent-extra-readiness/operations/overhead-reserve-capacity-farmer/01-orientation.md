# Stage 1 — Orientation

Question: does the agent see crew hours, truck slots and the per-phase overhead reserve before placing orders?

## What works

- **source-verified** `get_action_capacity` (`tools/registry/scheduler.ts:193-330`) returns
  `windowHours`, `crewHours`, `availableCrewHours`, `overheadReserveHours`,
  `overheadReserveHoursPerDay`, `crew`/`effectiveCrew`, `machines`, `trucks`, `boundMachines`,
  `schedulableMachines`, `schedulableCrew`, milking/duty/chore reserves, queue depth, paused
  orders with predicted clear tick, owner hours and apiary/livestock chore capacity.
- **source-verified** `observe-views.ts:5304` also builds a capacity view for the observation
  from `capacityResourcesForState`, so the agent sees capacity even without the tool call.

## Gaps

- The report has no `boundOperators`, `freeOperatorSlots`, `boundTrucks` or `freeTruckSlots`,
  so "schedulable" is not the dispatchable remainder (see stage 2).

## Fix

- Add those four fields, computed with `boundOperatorIds`/`boundTruckSlots` on resource-holding
  orders, and label `schedulableCrew` as a total rather than a free count.
