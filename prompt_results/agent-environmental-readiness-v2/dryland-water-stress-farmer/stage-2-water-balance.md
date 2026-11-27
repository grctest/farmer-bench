# Stage 2 — Water balance

**Verdict: Functional.** Each field soil profile is updated every quarter-day with infiltration, runoff, gravity/tile drainage and evapotranspiration; the drought flag suppresses rain and raises ET demand.

## Design intent

`lat.md/weather.md#Field weather#Per-field weather and soil settlement` states weather reaches soil at quarter-day scale and `updateSoilWithFlux` is the sole writer of tile drainage; `lat.md/crops.md#Soil` owns water truth.

## Traced caller chain

`agronomy.ts#createAgronomySystem.run:781-890` → `settleFieldWeatherAndSoil` (`agronomy-field-weather.ts:68-103,249-272`) → `weatherForField` (`weather.ts#weatherForField:803-829`) → `updateSoilWithFlux(field.soil, {precipMm, et0Mm, airTempC, drainageRetentionFactor, tileDrainageMm})` (`soil.ts#updateSoilWithFlux:491-612`) → `soil.waterMm` written into the field (`agronomy.ts:1050-1092`).

## What works (source-verified)

- Infiltration is `min(precipMm, infiltrationCapacityMm(texture, OM) × hours ?? 50)`; runoff is the remainder; gravity drainage drains above field capacity; ET is limited by water above wilting point (`soil.ts:501-538`).
- Under an active drought event, precipitation is zeroed and ET0 is multiplied by 1.5 at the field flux (`agronomy-field-weather.ts:252,268`), so a dry spell really draws the profile down.
- Tile drainage is computed by `tileDrainageForSoilWater` and applied in the same flux; the night-only `DRAINAGE_NIGHT` notice reports the applied depth (`agronomy-field-weather.ts:257-295`).
- Water-filled pore space, trafficability and drown-out gates read the same updated soil (`agronomy.ts:955-965,1093-1097`).

## What is broken / missing for an AI agent (source-verified)

- When `hours` is undefined the infiltration cap is a flat 50 mm (`soil.ts:501-508`), not the texture-driven `infiltrationCapacityMm` that the docs emphasize; the live quarter-day flux does not pass `hours`.
- `[runtime-probed]` No drought event fires on seed `"1"` (see Stage 3), so the 1.5× ET uplift and rain suppression are dormant in the example year — the balance still runs, but without the lens's defining dry spell.
- Soil moisture is observable only as `soilWaterMm`/WFPS; the agent cannot see the flux terms (infiltration, drainage, ET) that caused a change.

## How to fix

Pass `hours` from the quarter-day cadence into `updateSoilWithFlux` so the published texture capacity governs infiltration, and publish the flux terms in `FieldObservation`. Arm a drought scenario/event on the example seed (see Stage 3) so the dry-spell branch is exercised.
