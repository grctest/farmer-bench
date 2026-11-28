# Capacity

Checks whether an agent owning zero machines sees usable contractor capacity through the public capacity tools, and whether truck-slot bounds still hold.

## Documented intent
- `lat.md/scheduler.md#Capacity` / `#Crew capacity caveat`: `capacityResourcesForState` derives crew from payroll and machines from the serviceable owned fleet; slots are schedulable crew after reserves.

## Current source
- `capacityResourcesForState` derives `crew = 1 + employed`, `machines = serviceable fleet`, `trucks = serviceable trucks`; no contractor term. `[source-verified]` (`engine/scheduler/capacity.ts:193–230`).
- `schedulableCrewSlots` / `crewSlotsAfterReserves` operate on those owned-fleet resources only. `[source-verified]` (`capacity.ts:468,483`).
- `get_action_capacity` returns `crew`, `machines`, `trucks`, `schedulableMachines`, `schedulableCrew`, `workOrders`, `pausedOrders`, `ownerStatus` — **no contractor block**. `[source-verified]` (`tools/registry/scheduler.ts:177–250`).
- `buildObservation` has no contractor-capacity view either. `[source-verified]` (no `contractor` field in `Observation`; `engine/observe.ts`).

## Gap
- **CG-1 (still open):** a contractor-only agent's capacity is invisible in `get_action_capacity` and the observation, even though `get_contractor_market` advertises 9 weeks of crew-days. `[source-verified]`.

## Verdict
Owned-fleet/truck-slot math: **pass**. Contractor capacity discoverability: **gap**.
