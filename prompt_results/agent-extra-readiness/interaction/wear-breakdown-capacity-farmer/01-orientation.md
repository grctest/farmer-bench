# Stage 1 — Orientation

## Question

Do `get_machinery_status`, `get_action_capacity` and `buildObservation` show condition, engine hours, `outOfService`, grounded state, and fleet-derived schedulable slots?

## Intended contract (docs)

`lat.md/machinery-labor.md#Machinery wear` (line 11) names `applyMachineWear`, `breakdownHazard`, `rollBreakdown`, `repairMachine`, `machineGrounded` and `repairQuoteCents` as the live wear/repair chain. `lat.md/scheduler.md#Capacity` (lines 27–29, 65–67) says `capacityResourcesForState` derives slots from the "serviceable fleet" and that `get_action_capacity` "reports the same slots". `lat.md/tools.md#Observations` (lines 21–24) says `buildObservation` projects work orders, notices, postings and capacity into one view. `lat.md/simulation.md#Phase clock` fixes the four-phase day and read-only tool visibility.

## What works

- `get_machinery_status` (`src/farmbench/tools/registry/machinery.ts#machineryToolEntries:148`) is live and rich: probe1 returned 10 opening machines with `machineId`, `condition`, `engineHours`, `outOfService`, `grounded` (`machineGrounded`), `delivered`, `readyTick`, `partsStatus`, `repairTimeDays`, `repairVendor` — exactly the fields an agent needs to plan around real slots.
- `get_action_capacity` (`src/farmbench/tools/registry/scheduler.ts#schedulerToolEntries:149`) reports `machines`, `schedulableMachines`, `boundMachines`, `pausedOrders` and `resumeTelemetry`; opening probe1 showed `machines: 10`, `schedulableMachines: 10`.
- `buildObservation` (`src/farmbench/engine/observe.ts#buildObservation:667`) calls `capacityResourcesForState(state)` at line 1111 and publishes `capacity.machineSlots` at line 1117; probe1's `get_observation` returned `machineSlots: 10`, matching the tool.
- In a crafted seed-1 breakdown state, `buildObservation` surfaces the stalled operation as an explicit recovery alert: `"till order WO-BREAK is paused by a machine breakdown — call repair_machine, then activate_work_order …"` (probe3), matching `lat.md/tools.md#Observations`.

## What is broken or missing for an AI agent

- **No per-machine condition/grounded detail in the observation.** `buildObservation`'s published keys (probe5: `activity, alerts, capacity, cashCents, ..., workOrders`) contain only the aggregate `capacity.machineSlots`; there is no `machines` view. The agent must call a separate tool to learn *which* machine is grounded.
- **The capacity figure carries a floor-1 lie.** `capacityResourcesForState` (`src/farmbench/engine/scheduler/capacity.ts:55`) returns `Math.max(base.machines, serviceableMachines)` with `DEFAULT_CAPACITY_RESOURCES.machines = 1` (line 40); probe1's floor case put all 10 machines at condition 0 / `outOfService` and both the helper and `get_action_capacity` still reported **1** slot. `buildObservation.machineSlots` inherits the same value.
- **No breakdown notice in the observation.** probe3 showed `noticeDelta: 0` at the breakdown moment and no breakdown code among observation notices; only the paused-order alert fires.

## Fix

1. Add a compact `machinery` view to `buildObservation` (near line 1117) listing each machine's `machineId`, `condition`, `outOfService`, `grounded` and `readyTick`, so the agent can see grounding without a second tool call.
2. Report the true serviceable count alongside the floored slot count (e.g. `capacity.serviceableMachines` from `capacityResourcesForState`'s internal filter) and drive agent-facing slot reporting from the true count when the fleet is non-empty (see F3).

## Evidence citations

`src/farmbench/tools/registry/machinery.ts:148-216`, `src/farmbench/tools/registry/scheduler.ts:149-236`, `src/farmbench/engine/observe.ts#buildObservation:667,1111,1117`, `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState:55,40`; `--seed 1` probes `probe1.ts` (`snapshots[0]`, `floorProbe`), `probe3.ts` (`breakdownFinance.observationAlerts`), `probe5b.ts` (`obsKeys`).
