# Capacity

Capacity readout is owned-fleet/headcount based; contractor slots are only consulted inside the booking handler, never in the scheduler or `get_action_capacity`.

- **S** `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState` derives crew as `1 + employed`, machines from delivered serviceable owned machines, trucks strictly from `grain_truck` prefix (`#TRUCK_EQUIPMENT_ID_PREFIX`). `#phaseCapacity`, `#availableCrewHours`, `#schedulableCrewSlots` and `#overheadReserveHoursForState` contain no contractor term; `DEFAULT_CAPACITY_RESOURCES` is crew 2 / machines 1 / trucks 1 with truck slots *not* floored.
- **S** `src/farmbench/tools/registry/scheduler.ts#get_action_capacity` (`:176`) calls `capacityResourcesForState`, `crewSlotsAfterReserves` and reports only `crew`, `machines`, `trucks`, `schedulableCrew`, `boundMachines`; it does not read `CONTRACTOR_SERVICE_IDS`, `contractorMarketView` or `state.scheduled` contractor bookings.
- **S** `src/farmbench/engine/scheduler/index.ts#runScheduler` binds work orders to owned machines/operators; `boundTruckSlots` still bounds trucks by the owned fleet. `lat.md/scheduler.md#Capacity` documents exactly this owned-fleet derivation, so the gap is with the prompt's expectation of a contractor-slot view, not with the documented model.
- **R** opening seed-1 `get_action_capacity`: `crew:1`, `machines:10`, `trucks:1`, `schedulableCrew:1`, `overheadReserveHours:1.36`, `availableCrewHours:4.717`, `boundMachines:0`, while `get_contractor_market` advertised 9 services with crew-day pools 11–69. No field in the capacity snapshot reflects those pools.
- **R** after three successful `hire_contractor` bookings (12 crew-days across weeks 1–2) the capacity snapshot shape was unchanged; no contractor field was added.

Verdict: the alternate path is usable through `hire_contractor` but **invisible** to the agent's capacity dashboard. Finding CG-1 (High): add an optional contractor-slot view sourced from the same market context; leave truck slots owned-fleet-bound as documented.
