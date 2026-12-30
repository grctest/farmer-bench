# Water holding and stress onset

## Scope

Available water between field capacity and wilting point drives real stress.

## What works

- Available water is `fieldCapacityMm - wiltingPointMm` per texture. `plantAvailableWaterFraction` and `waterStress` read that span and return a 0..1 deficit (`src/farmbench/engine/soil.ts#plantAvailableWaterFraction`, `#waterStress`).
- Transpiration is capped by available water: `updateSoilWithFlux` computes `et = min(waterAfterDrain - wiltingPointMm, et0Mm)` and clamps water between wilting point and field capacity, so depletion to the wilting point reduces actual ET to zero.
- The live crop-quality channel combines both paths: `legacyWaterQuality = 1 - waterStress(cropNutrients.soil)` and the calibrated `etDeficitYieldFactor` via `etWaterQualityFactor` (`src/farmbench/engine/agronomy.ts`, around `waterChannel`). In `etWaterQualityFactor` the result is `min(legacy, ET-deficit factor)`.
- `waterStress` is also consumed by the Night irrigation timer (`src/farmbench/engine/automation.ts`) and by `get_soil_status`/`get_observation` (via the field projection).
- Runtime: the 13-day live trace on seed `1` shows the loam field drawing down from 140 mm to 119.7 mm and `waterStress` rising 0.51 → 0.67 before a 15.4 mm rain event recharges it. The 365-day engine projection shows all six textures reaching the wilting point in seed `1`'s drought regime, with no irrigation.

## What is broken or missing for an agent

1. **Three textures only, in pairs.** `CAPACITY` and `WILTING` are identical for sand/sandy_loam, loam/silt_loam and clay_loam/clay (`src/farmbench/engine/soil.ts`). The six-texture matrix collapses to three water profiles, so half the labels make no water-physics difference.
2. **The legacy linear deficit still dominates the calibrated Ky response.** `legacyWaterQuality = 1 - waterStress` is an aggressive linear term: at 50% available water it already halves quality, while the calibrated Ky curve would allow more. `etWaterQualityFactor` takes the minimum, so the calibrated `WATER_STRESS_KY` path only matters where it is more restrictive. This makes moderate depletion look harsher than the published Ky table implies.
3. **Organic-matter water retention is dead.** `organicMatterWaterRetentionBonusMm` has no production caller; organic matter only slightly raises hydraulic conductivity (`1 + om/100`) and mineralization. The field capacity does not move with organic matter.
4. **Texture does not change recession time.** Gravity drainage above field capacity is texture-independent, so after the same storm a sand and a clay field return to trafficability at the same rate even though their hydraulic conductivities differ by ~40×. Texture's water-holding edge is therefore mostly a capacity/threshold effect, not a drain-down effect.

## Evidence

- Evidence class: `source-verified` + `runtime-probed`.
- Runtime: 13-day live soil trace; 365-day engine water-balance projection; `waterStress` / trafficability values by texture and water level.
- Source: `src/farmbench/engine/soil.ts#waterStress`, `#plantAvailableWaterFraction`, `#updateSoilWithFlux`, `src/farmbench/engine/agronomy.ts` (`etWaterQualityFactor` call site), `src/farmbench/engine/automation.ts`.

## Status

- Outcome: **works** — available water genuinely drives stress and yield quality; calibration and texture-table fidelity are the gaps.

