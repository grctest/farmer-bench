# Stage 5 — Schedulable slots

## Question

Does `schedulableCrewSlots` enforce the machine/truck-slot cap on dispatch?

## Intended contract (docs)

`lat.md/scheduler.md#Capacity`: "Crew, machines, and trucks bound how much work a phase can absorb," with `schedulableCrewSlots` converting resources into schedulable slots and truck slots bounded against the `trucks` fleet. `lat.md/scheduler.md#Scheduling loop` says the scheduler "enforces qualification, truck-slot, and fatigue rules."

## What works

- **`schedulableCrewSlots` is live on the booking path.** `activateOperationWorkOrder` calls it (`registry-work-order-activation.ts:700-704`) and queues with `phase_capacity` when bound operators reach the limit (`:711-723`). Seed-1 probe `out-booking-gate.json`: 2 operators bound, `schedulableCrew 2`, the third activation is `queued / phase_capacity`. This is a real state mutation (the order's status and bindings change), not a notice.
- **Machine slots are enforced on both paths.** Booking checks `boundMachineIds(otherOrders).length >= effectiveResources.machines` (`:712`); auto-dispatch computes `availableSlots` from `machines − boundMachines` (`scheduler/index.ts:326-332`) and `availableSlotsFor` (`:687-696`). Machines derive from the serviceable fleet (`capacity.ts:62-72`), so buying/servicing kit raises this cap (Stage 6).
- **Truck slots are enforced where they apply.** `boundTruckSlots` (`scheduler/index.ts:232-242`) counts active/held haul orders, and auto-dispatch keeps a haul order queued while `boundTruckSlots(workingOrders) >= truckSlots` (`:530-537`); resume honors it at `:810-813`. Seed-1 probe `out-overload.json`: 2 queued hauls with `trucks 1` → 1 active, 1 queued (`truckCapEnforcesOne: true`).

## What is broken or missing for an AI agent

- **`schedulableCrewSlots` is absent from auto-dispatch and resume.** A `grep` over `src/` finds only two callers: the tool readout (`registry/scheduler.ts:224`) and the booking gate (`registry-work-order-activation.ts:704`). `runScheduler` (`:326-332`), `availableSlotsFor` (`:687-696`) and `resumeWeatherPausedOrders` (`:757`) all use raw `crew`. Probe `out-crew-slots.json`: with `crew 3 / schedulableCrew 2`, auto-dispatch binds all three operators. The agent is told "2" and the engine does "3."
- **`schedulableCrewSlots` does not enforce machine or truck caps by itself** — despite the stage question's wording, it is crew-only by construction (`capacity.ts:213-226`). Those caps live in separate code paths listed above. The tool exposes them as separate fields (`schedulableMachines`, `trucks`), so an agent must combine three numbers itself; the observation exposes only `machineSlots`/`crewSlots` (Stage 1).
- **Truck cap cannot be raised by play.** `capacityResourcesForState` returns `trucks: base.trucks` unconditionally (`capacity.ts:73`), so the cap is always the default `1` regardless of how many haul-capable machines exist (`out-overload.json`: 10 machines, `trucks 1`, `trucksDerivedFromFleet: false`). The docs' "bounded against the `trucks` fleet" is only true of a hard-coded fleet of one.

## Fix

1. Compute `effectiveCrew = schedulableCrewSlots(effectiveResources.crew, resolveOverheadReserveHours(state, resources))` once in `runScheduler` (`scheduler/index.ts:264`) and use it for `availableSlots`, `availableSlotsFor` and the resume path (`:326-332,687-696,757`).
2. Derive `trucks` from the live serviceable fleet in `capacityResourcesForState` (`capacity.ts:69-77`), e.g. `Math.max(base.trucks, serviceableHaulCapableMachines)`, so hiring/buying haul capacity actually raises dispatch slots; keep the default as a floor, not a ceiling.
3. Re-export a single combined `dispatchSlots` view from `get_action_capacity` (crew/machine/truck together with the reserve) so the agent does not have to reconcile three independently-computed numbers.

## Evidence citations

`src/farmbench/engine/scheduler/capacity.ts:62-73,213-226`, `src/farmbench/tools/registry-work-order-activation.ts:700-723`, `src/farmbench/engine/scheduler/index.ts:232-242,264,326-332,530-537,687-696,757,810-813`, `src/farmbench/tools/registry/scheduler.ts:219-224`; `--seed 1` probes `out-booking-gate.json`, `out-crew-slots.json`, `out-overload.json`.
