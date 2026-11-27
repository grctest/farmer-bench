# Stage 2 — Trafficability

**Question:** is fieldwork genuinely blocked when soil is saturated or frozen (`isTrafficable`, `soilTrafficabilityReason`)?

## What works

- `isTrafficable` (`src/farmbench/engine/soil.ts:575-583`) returns false when `temperatureC < 2` or when `plantAvailableWaterFraction >= TRAFFICABILITY_MAX_AVAILABLE_WATER_FRACTION` (0.95, `soil.ts:400`). The reason helper (`soil.ts:410-419`) uses the same constant and the same `< 2` threshold, so "frozen" and "saturated" are now consistent with the block.
- The block is recomputed every phase in the live agronomy tick, not only at night: `agronomy.ts#createAgronomySystem` runs the field pass each tick (`src/farmbench/engine/agronomy.ts:575-589`) and writes `trafficable` from `isTrafficable(cropNutrients.soil)` plus flood/tile-reopen overrides (`agronomy.ts:721-731,814`). This is fresher than the prior audit's nightly-only snapshot.
- Flood also closes fields (`agronomy.ts:722`) and sound tile can reopen saturated ground through `tileReopensField` (`agronomy.ts:724-731`).
- The gate is hard at order creation: `FIELD_NOT_TRAFFICABLE` in `registry-work-order-planting.ts:337,997` and `registry-work-order-harvest.ts:72,302`, and at scheduler dispatch (`scheduler/index.ts:525,678,991,1048`).

## What is broken / missing for an agent

- The **saturated branch is fragile**. Rain is applied to soil as `precipMm / 4` per phase and gravity drainage removes everything above field capacity on default untile fields (`src/farmbench/engine/agronomy-field-weather.ts:203-211`; `soil.ts#updateSoilWithFlux:461-479`; `controlledDrainageRetention` returns 0 without a controlled outlet, `water-operations.ts:401`). With `CAPACITY` 120–260 mm and `saturation` 0.24–0.51, plant-available water can approach field capacity on a heavy gamma-rain day (`weather.ts:348-353`, cap 150 mm at `:180`), but there is no multi-day rain accumulator that carries surface ponding into `isTrafficable`, and ET is applied in the same step. Frozen days are reliable; saturated days are not (F-47-04).
- `plantAvailableWaterFraction` and the mud wear helper use different ratios (available water fraction vs `waterMm / fieldCapacityMm`), so a field can be trafficable while already accruing mud wear, or closed with no mud-wear debit. Not wrong per se, but the agent sees two different "wetness" numbers.

## How to fix

Feed `soilWeatherFlux.waterFlux.pondedMm` (already computed at `agronomy-field-weather.ts:502-505` in `soil.ts`) back into the next phase's `isTrafficable` via `waterFilledPoreSpace(soil, ponded)`, and raise the trafficability rain signal by using the daily total on the night pass rather than `precipMm/4` at every phase. Add a fixed-seed assertion that a spring field flips `trafficable:false` for at least one day on seed 1.

**Docs:** `lat.md/crops.md#Soil`, `lat.md/weather.md#Daily weather`, `lat.md/environmental-systems.md#Environmental readiness integration`.
