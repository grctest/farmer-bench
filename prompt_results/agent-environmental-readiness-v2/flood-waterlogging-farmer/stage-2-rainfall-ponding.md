# Stage 2 — Rainfall ponding

**Question:** does prolonged rain actually pond fields and block work orders? **Verdict: broken / unreachable in a fixed-seed year.**

## Design intent
`lat.md/weather.md#Daily weather` says the calibrated generator (Ames anchor, wet/dry Markov spells, Gamma precipitation bands) drives live rain; `lat.md/weather.md#Work windows` says `assessWorkWindow` combines smoke, lightning and trafficability; `lat.md/simulation.md#Tick ordering` requires these effects to settle in the nightly tick. `lat.md/environmental-systems.md#Environmental readiness integration` expects flood incidents and environmental stress to settle in a 365-day run.

## What works
- The live generator is regime-aware (`weatherForRunDay`, `src/farmbench/engine/weather.ts:1465-1499`) and rain accumulators are advanced per field at Night via `nextFieldRainAccumulator` (`src/farmbench/engine/agronomy.ts:817`, `src/farmbench/engine/weather.ts:103-121`).
- An active `flood` event sets a work block and a 0.7 quality factor (`src/farmbench/engine/agronomy.ts:711-715,999`) and drowns young stands (`:1067-1072`).
- `workWindowForDay` / `assessWorkWindow` exist and feed alerts (`src/farmbench/engine/work-windows.ts`).

## What is broken for an AI agent
- **Rain amounts cannot pond a field.** Read-only probe over 365 days, seed 1: max daily precipitation ≈ 16.1 mm, max 48 h ≈ 16.4 mm; the live soil update receives `precipMm: localWeather.precipMm / 4` per phase (`src/farmbench/engine/agronomy-field-weather.ts:204`) and `updateSoilWithFlux` infiltrates up to a flat 50 mm before any runoff (`src/farmbench/engine/soil.ts:448-456`). Result: `runoffMm = 0` every phase, so no surface ponding is ever created; max WFPS 0.348 (loam), well below the 0.85 waterlogging onset (`src/farmbench/engine/yield.ts:131-140`).
- **No work-order block from wetness.** `field.trafficable` is recomputed from `isTrafficable` (frozen or ≥0.95 PAW) or `tileReopensField` (`agronomy.ts:721-731`); neither gate is reachable from rain in the shipped seeds (stage 1). `assessWorkWindow` therefore reports trafficable on every unfrozen day.
- **Flood events are not reachable in the default year.** Direct RNG probe of the event trigger (`uniform(seed,'events',day,rngPhaseCoordinate(0,phase,'event','flood'),0) < 1-(1-0.05)^(1/1460)`, exactly `src/farmbench/engine/events.ts:246-286`) gives 0 flood events for seeds 1, 2 and 3. Even at 5× the catalog probability seed 1 still yields 0. The scenario's intended "elevated shock frequency" is discarded by `shockFrequencyMultiplierFor` (stage 4).

## How to fix
1. Use a real 48 h accumulator and a texture-limited event infiltration (`infiltrationCapacityMm(texture, OM) × hours` is implemented at `src/farmbench/engine/soil.ts:448-451` but `hours` is never passed by the live caller, so the flat 50 mm cap always wins). Pass `hours` from the event duration and stop dividing a daily total by four where a daily amount is required.
2. Persist `pondDepthMm` from `pondDepthMmForField`/`drainageNightEffects`, and have `isTrafficable`/`assessWorkWindow` block fieldwork while pond depth exceeds a published threshold for N consecutive days.
3. Make floods reachable on fixed seeds: either raise the catalog `annual_probability` for `flood`, or add a deterministic campaign/scenario that forces a flood on a stated day, and fix the shock-frequency parser (stage 4). Add a seed-1 test asserting ≥1 flood event and a non-trafficable ponded field in a flood-response scenario.
