# Stage 2 — Capacity report

Question: does `get_action_capacity` report the same slots the scheduler can bind?

## What works

- **source-verified** the tool reuses the production derivations
  (`capacityResourcesForState`, `phaseCapacity`, `resolveOverheadReserveHours`,
  `crewSlotsAfterReserves`, `parlorHoursForState`, `dutyHoursReservedForState`), so the reserve
  and hours it prints are the scheduler's numbers
  (`tools/registry/scheduler.ts:199-270`; `scheduler/index.ts:676-711`).
- **source-verified** machines are netted: `boundMachines` counts resource-holding orders and
  `schedulableMachines = machines - boundMachines` (scheduler.ts:221-244).

## Gaps

- **Confirmed suspected seam.** `schedulableCrew: crewAfterReserve.slots` is
  `effectiveCrew` whenever crew hours remain (`capacity.ts:744-752`), with no subtraction of
  already-bound operators, while the activation gate queues when
  `boundOperatorIds(otherOrders).length >= schedulableCrew`
  (`registry-work-order-activation.ts:1017-1065`). An agent reading the report can believe N
  operators are free when N are already bound.
- Trucks are reported only as a total (`trucks: resources.trucks`); the dispatch cap
  `boundTruckSlots(workingOrders, state) >= truckSlots` (`scheduler/index.ts:1261-1266,1735,1795`)
  is invisible in the report.

## Fix

- In `get_action_capacity`, compute
  `freeOperatorSlots = max(0, crewAfterReserve.slots - boundOperatorIds(holdingOrders).length)`
  and `freeTruckSlots = max(0, resources.trucks - boundTruckSlots(holdingOrders, state))`, and
  report both. Export `boundTruckSlots` from the scheduler barrel for the tool.
