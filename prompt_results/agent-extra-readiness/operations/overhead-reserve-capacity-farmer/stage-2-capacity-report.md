# Stage 2 - Capacity report

Tool: `src/farmbench/tools/registry/scheduler.ts#get_action_capacity` (`registry/scheduler.ts:192-340`). Live caller: `TOOL_REGISTRY` through `schedulerToolEntries` (`registry/scheduler.ts:188`), dispatched by `src/farmbench/runner/dispatcher.ts#invokeTool` in any phase.

## What the report computes (verified)

- Resources: `capacityResourcesForState(state, context?.capacityResources ?? DEFAULT_CAPACITY_RESOURCES, context?.catalog?.equipment)` (`:199-203`). Live crew = 1 owner + employed hands, machines = serviceable fleet, trucks = serviceable truck fleet (see [stage 6](stage-6-defaults.md)).
- Reserve: `resolveOverheadReserveHours(state, resources)` (`:212`), the same function dispatch calls.
- Slots: `crewSlotsAfterReserves(state, capacity, effectiveCrew, reserve)` (`:214-219`).
- Machine bindings: `boundMachines` counts `reserved/active/paused_*` orders with a `machineId` (`:220-232`); `schedulableMachines = machines - boundMachines`.

## Where it disagrees with dispatch

Dispatch computes (`src/farmbench/engine/scheduler/index.ts:734-742`, `:804-809`, `:1242-1257`):

- `crewAfterReserve` exactly like the tool, then `bookingCrewSlots = crewHoursBudget > 0 ? slots : 0`;
- `truckSlots = effectiveResources.trucks`, `truckSlotsInUse = boundTruckSlots(nonActiveOrders, state)`, and refuses a truck order while `truckSlotsInUse >= truckSlots` (`:1242-1247`, `:821-826`);
- per order, `availableSlotsFor(effectiveResources, usedMachineIds.size, usedOperatorIds.size, bookingCrewSlots)` (`:1253-1257`), i.e. `min(machines - usedMachines, crewSlots - usedOperators)` (`engine/scheduler/capacity.ts:668-683`).

The tool reports `schedulableCrew = slots` **without subtracting bound operators**, and reports `trucks` **without bound truck slots**. Its `schedulableMachines` does subtract bound machines. The result overstates capacity whenever an operator or truck is already bound.

## Fix

Add `dispatchSlots: availableSlotsFor(resources, boundMachines.size, boundOperators.size, crewAfterReserve.slots)`, `boundTrucks: boundTruckSlots(state.workOrders, state)` and `truckSlotsFree` to the tool payload - all helpers already exist and are exported from `engine/scheduler/index.ts` and `capacity.ts`.
