# Stage 4 — Producer system

Persona step: confirm agronomy writes the state the scheduler consumes.

## Source-verified producer

`src/farmbench/engine/agronomy.ts#createAgronomySystem` (775–1659) returns a `TickSystem` named `agronomy`. For each field it:
- resolves seeded weather via `weatherForRunDay` (786–791),
- settles soil water/temperature through `settleFieldWeatherAndSoil` (866–879),
- computes `soilTrafficable` from `isTrafficable(cropNutrients.soil)` plus tile drainage (956–965),
- folds flood events and `trafficOverride` into `trafficable` (966–970),
- writes `trafficable` onto the updated field object at line 1058, returned in `state.fields`.

The system is registered in `src/farmbench/engine/systems.ts#createStandardSystems` lines 185–191 and reached on every `runTick` via the loop at `src/farmbench/engine/tick.ts:99-101`. `lat.md/simulation.md#Tick ordering` names agronomy as the producer slot.

## What works / what is broken

- **Works**: the producer is live — it is not a published helper with no caller. It writes a real `FarmState.fields[].trafficable` mutation each tick, derived from current soil and weather.
- **Broken**: because slot order is scheduler-before-agronomy, the value written here becomes visible to the consumer only on the *next* tick. On the tick it is computed, it is already too late for dispatch.
- **Fix**: export the trafficability computation as a pure shared helper (e.g. `trafficabilityForField(state, field, clock, seed)` from `agronomy.ts`) and have the scheduler call it, so the same function is authoritative regardless of slot position; leave the agronomy write in place as the persisted truth for observation.
