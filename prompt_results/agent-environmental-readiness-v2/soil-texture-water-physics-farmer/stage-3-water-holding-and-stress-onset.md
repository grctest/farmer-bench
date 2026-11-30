# Stage 3 — Water holding and stress onset

Available water between field capacity and wilting point must drive real stress.

## What works
`createSoil` seeds water at 70% of capacity; `fieldCapacityMmForTexture` and `wiltingPointMmForTexture` are real tables (`soil.ts:263-270`). `waterStress` computes a 0–1 index from available water (`:621-628`) but is explicitly advisory. Live yield stress is `etDeficitYieldFactor` with `WATER_STRESS_KY` (`src/farmbench/engine/yield.ts`), documented in `lat.md/crops.md#Yield and harvest`; `lat.md/crops.md` now labels `waterStressFactor` advisory with no production caller.

## What is broken or missing for an agent
The advisory `waterStress` index is not the settlement channel, and the observation does not name its advisory status. With F1 unresolved, texture only indirectly changes ETa/ETm through a flat-infiltration water balance.

## Fix
Label the index `legacyWaterQuality`/advisory in the observation and complete F1 so texture actually shifts stored water.

## Evidence
[S] source-verified; the former advisory-versus-live mismatch is resolved.

## Renewal (current source)

Stage is functional: `createSoil` seeds texture-derived field capacity/wilting point, `updateSoilWithFlux` (with `hours: 6`) sets live soil water, and `etDeficitYieldFactor`/`WATER_STRESS_KY` (`yield.ts`) is the settlement channel. `waterStressFactor` is documented advisory, so no live-path contradiction remains.
