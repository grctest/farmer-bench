# Stage 2 — Capacity report

Question: does `get_action_capacity` report the same slots the scheduler can bind?

## What works (source-verified)

The tool reuses production derivations rather than a second authority:

- `registry/scheduler.ts:201-213`: `capacityResourcesForState(state, context?.capacityResources ??
  DEFAULT_CAPACITY_RESOURCES, context?.catalog?.equipment)`, `capacityWithChoreReserve`,
  `phaseCapacity`, `resolveOverheadReserveHours`, `crewSlotsAfterReserves` — the same chain the
  scheduler uses at `scheduler/index.ts#createSchedulerSystem:2292-2306` and in `runScheduler`
  (`:708-716`).
- Machine slots **are** netted: the tool builds a `Set` of machine ids from resource-holding
  orders (`:226-238`, statuses matching `work-orders.ts#RESOURCE_HOLDING_STATUSES:1759-1765`) and
  reports `schedulableMachines = machines - boundMachines.size` (`:293-296`).

## What the scheduler actually binds

| Quantity | Tool result | Dispatch truth | Agreement |
|---|---|---|---|
| Crew hours | `crewHours` = window crew hours − milking only (`:272-276`); `availableCrewHours` = reserve-adjusted (`:286`) | `crewHoursBudget = crewAfterReserve.crewHours` (`scheduler/index.ts:715`), decremented as orders progress (`:1193`) | `availableCrewHours` agrees; `crewHours` does not represent the binding budget |
| Crew slots | `schedulableCrew = crewAfterReserve.slots` (`:297`) | `availableSlotsFor(resources, usedMachineIds.size, usedOperatorIds.size, bookingCrewSlots)` (`:1266-1271`, `:1346-1351`) | **No** — tool gross, dispatch net |
| Machine slots | `schedulableMachines` netted by `Set` (`:293-296`) | `effectiveResources.machines - boundMachineIds(nonActiveOrders).length` (`:782-788`) | Yes (same status authority) |
| Truck slots | `trucks` raw (`:291`) | `truckSlots = resources.trucks`, `boundTruckSlots(...)` gate (`:798-799, 833-836, 1257-1262`) | **No** — tool never nets bound trucks |
| One-order constraint | not surfaced | `capacityTruthView.dispatchSlots` / `governingConstraint` (`capacity.ts:1039-1083`) | **No** — helper has no tool caller |

`lat.md/scheduler.md#Capacity` and `#Crew capacity caveat` claim
"`get_action_capacity` reports the same slots" and "the same slots the scheduler can bind";
the table shows that holds for machines and reserve-adjusted hours, not for operators or trucks.

## Confirmed suspected seam (F1)

The suspected dead/advisory seam is real but narrower than first stated: the tool **does** report
reserve-adjusted `availableCrewHours` and `schedulableCrew`, and the reserve **is** shared with
dispatch through `resolveOverheadReserveHours`. What it never reports is the net remainder:

- Live caller chain for the gap: `schedulerToolEntries#get_action_capacity`
  (`registry/scheduler.ts:194-336`) → dispatcher `invokeTool` (`dispatcher.ts:1537-1556`) → agent.
  The tool computes `schedulableCrew` at `:297` and `trucks` at `:291` but never calls
  `work-orders.ts#boundOperatorIds` (`:1818-1822`) or `scheduler/index.ts#boundTruckSlots`
  (`:508`). Both are live elsewhere (activation `:1036-1045`; dispatch `:799, 1259`), so the
  numbers exist in the engine but are not projected to the agent.
- `capacity.ts#capacityTruthView:1039-1083` already computes `dispatchSlots` with
  `availableSlotsFor(...)` (`:1057-1062`), but its **only** live caller is
  `capacityWithChoreReserve` (`:801`), which reads just `.choreReserveHours`. No tool result
  includes `dispatchSlots` or `governingConstraint`. A second defect in that helper is recorded
  as F4.

Observed effect (static): an agent that over-hires/over-orders reads N crew slots and 1 truck
while N operators and the truck are already bound; the next dispatch tick queues the order
(`queueWorkOrder(order, 'phase_capacity')`, `scheduler/index.ts:829-836, 1378-1401`) and emits
`CAPACITY_SHORTFALL` with `enablingTool: 'hire_contractor'`.

## Fix

In `registry/scheduler.ts#schedulerToolEntries` `get_action_capacity` invoke:

1. Import `boundOperatorIds` from `engine/scheduler/work-orders.ts` and `boundTruckSlots` from
   `engine/scheduler/index.ts` (the file already imports from both modules).
2. Compute `holdingOrders` with `isResourceHoldingStatus`, then
   `boundOperators = new Set(boundOperatorIds(holdingOrders)).size`,
   `freeOperatorSlots = Math.max(0, crewAfterReserve.slots - boundOperators)`,
   `boundTrucks = boundTruckSlots(holdingOrders, state)`,
   `freeTruckSlots = Math.max(0, resources.trucks - boundTrucks)`.
3. Publish `dispatchSlots = availableSlotsFor(resources, boundMachines.size, boundOperators,
   crewAfterReserve.slots)` (or call `capacityTruthView` and take its `dispatchSlots` after F4
   is fixed).
4. Make `crewHours` reserve-adjusted or rename it `nominalCrewHours`.

**Evidence:** source-verified; dispatcher probe skipped, so the late-queue effect is inferred
from the dispatch code path, not executed here.
