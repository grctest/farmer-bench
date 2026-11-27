# Stage 2 — Baseline capacity

## Question

Does `capacityResourcesForState` derive resources from live state (machinery, crew, contractors) rather than from a constant?

## Intended contract (docs)

`lat.md/scheduler.md#Capacity:25-29` says crew, machines, and trucks bound how much work a phase can absorb and that "`overheadReserveHoursForState` holds back a minimum reserve from each phase, and truck slots are bounded against the `trucks` fleet." `lat.md/scheduler.md#Crew capacity caveat:65` states `capacityResourcesForState` "derives real slots from hands and the serviceable fleet; hiring or buying kit raises binding capacity." `lat.md/machinery-labor.md#Contractor capacity:43-47` describes a separate crew-day pool for custom work.

## What works

- `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState:55-78` computes `crew = 1 + employed` from `state.labour.workers` (`:59-61,71`), `machines = Math.max(base.machines, serviceableMachines)` from `state.machinery.machines` filtered by `condition > 0`, `!outOfService`, `!machineGrounded` and `machineDelivered(...)` (`:62-68,72`), and `ownerCapacityMultiplier` from `state.extendedSystems.ownerInjury` (`:74-77`). It is not a constant.
- The `--seed 1` discovery probe found a 10-machine opening fleet and `capacityResourcesForState(state) = {crew:1, machines:10, trucks:1}`, matching `get_action_capacity` and `Observation.capacity` exactly. `DEFAULT_CAPACITY_RESOURCES` is `{crew:2, machines:1, trucks:1}` — visibly different from the live result, proving the live value is not the constant.
- The dispatcher recomputes this on **every tool call**: `src/farmbench/runner/dispatcher.ts:1310-1313` passes `capacityResourcesForState(session.run.state, session.capacityResources)` into the tool context; `src/farmbench/tools/registry/scheduler.ts:156-160` and `registry-work-orders.ts:1505-1507`, `registry-work-order-zones.ts:274-276`, `registry-work-order-activation.ts:80` all recompute from the current state. `src/farmbench/engine/observe.ts:1111` recomputes for the prompt view.
- `src/farmbench/engine/scheduler/index.ts#runScheduler:264` recomputes `effectiveResources = capacityResourcesForState(state, resources)` each tick; the baseline full-year probe observed the machine slot fall from 10 to 9 by year end as fleet condition decayed — direct evidence of per-phase recomputation, not a session snapshot.

## What is broken or missing for an AI agent

- **Trucks are not derived from state.** `capacity.ts:73` returns `trucks: base.trucks`, which defaults to `DEFAULT_CAPACITY_RESOURCES.trucks = 1`. The opening fleet already contains `grain_truck_25t`, yet the truck slot is 1; `lat.md/scheduler.md#Capacity:29`'s "truck slots are bounded against the `trucks` fleet" is not implemented. Consequence: `src/farmbench/engine/scheduler/index.ts:504,533-538,811-813` gate haul dispatch at one truck slot regardless of the fleet.
- **Contractors are absent from the resource derivation.** `capacityResourcesForState` reads only `state.labour.workers` and `state.machinery.machines`; `bookContractor` (`src/farmbench/engine/contractor-capacity.ts:265`) and `hire_contractor` (`registry/machinery.ts:806`) never feed it. The contractor `--seed 1` probe kept `crew:1, machines:10, trucks:1` after a successful booking.
- `base.crew` is overwritten rather than used as a floor (`capacity.ts:71`); see stage 6.

## Fix

1. Derive `trucks` from serviceable truck machines (delivered, `condition > 0`, not grounded/out of service), floored by `base.trucks`, mirroring the machine filter at `capacity.ts:62-68`.
2. Either add active contractor bookings as temporary crew slots in `capacityResourcesForState`, or state explicitly in `lat.md/machinery-labor.md#Contractor capacity` that contractor crew-days are a separate market pool that never rebinds dispatcher slots.
3. Keep the per-call recomputation at `dispatcher.ts:1310` and `index.ts:264`; add a regression asserting the slot changes after a mid-session purchase.

## Evidence citations

`src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState:55-78`; `src/farmbench/runner/dispatcher.ts:1310-1313`; `src/farmbench/engine/scheduler/index.ts#runScheduler:264,504,533-538,811-813`; `src/farmbench/engine/observe.ts:1111`; `src/farmbench/engine/contractor-capacity.ts#bookContractor:265`; `src/farmbench/tools/registry/machinery.ts:806`; `--seed 1` probe fields `discover.opening`, `baseline.direct`, `baseline.fleetSize`, `contractor.capacityBefore/After`, `year.baseline.capacityEnd`.
