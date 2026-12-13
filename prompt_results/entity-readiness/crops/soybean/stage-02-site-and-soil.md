# Stage 02 - Site and soil: best and worst ground (`soybean`)

- **Verdict:** Partially functional
- **Evidence class:** source-verified; runtime **not re-probed**.
- **Prompt contract:** soil-class multiplier, `phQualityFactor`, `isTrafficable`, `soilTrafficabilityReason`, compaction, stone penalty and per-field rain/hail read before committing; `rotationPathogenPressure` for a preceding soybean/alfalfa/cover mix returns +2% quality and the legume N credit; pollination-adjacent spray caution at flowering.

## Claimed behaviour

Soybeans want deep, well-drained, trafficable ground. The engine should price light/heavy soil, pH, waterlogging, compaction, stone load, hail/rain microclimate, rotation memory and flowering spray adjacency before the agent commits.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Soil-class yield multiplier (whole field) | Pass | `src/farmbench/engine/crop-completion.ts#applyPlantCompletion` reads `soilClassYieldMultiplier(field.soilClass)` into `yieldPotential` (`src/farmbench/engine/yield.ts#yieldPotential`) |
| Soil-class multiplier (zone path) | Fail | `src/farmbench/engine/crop-zones.ts#plantZone` hardcodes `soilClassMultiplier: 1` (lines 516, 559) |
| pH quality | Pass | `src/farmbench/engine/soil.ts#phQualityFactor` consumed by soil grading/harvest quality; `src/farmbench/engine/soil-grading.ts#soilGradingQualityFactor` at harvest |
| Trafficability + reason | Pass | `src/farmbench/engine/soil.ts#isTrafficable`, `#soilTrafficabilityReason`; work-order gate `src/farmbench/tools/registry-work-order-harvest.ts` returns `FIELD_NOT_TRAFFICABLE`, planting path reports seedbed wetness |
| Compaction / stone penalty | Pass | `soilGradingQualityFactor` (compaction, deep compaction, rooting depth, stone load); `stoneBruiseDockagePct` x `stoneDockageSensitivityForCrop` at harvest |
| Per-field rain/hail variation | Pass | `src/farmbench/engine/weather.ts#fieldWeather`, `#hailDamageForField`; `hailDamageFactor` in `src/farmbench/engine/yield.ts` |
| Rotation pathogen pressure | Pass | `src/farmbench/engine/crop-quality.ts#rotationPathogenPressure`, `#ROTATION_PATHOGEN_HOST_GROUPS`, `#ROTATION_INTERVAL_YEARS` (soybean interval 1) |
| +2% legume quality | Pass | `src/farmbench/engine/crop-quality.ts#refinedRotationQualityFactor` (1.02 when last is soybean/alfalfa/cover_mix and successor is not canola); live at `src/farmbench/engine/agronomy.ts` (line 1992) and `src/farmbench/engine/spatial/grid-tick.ts` (line 705) |
| Legume N credit | Pass | `src/farmbench/engine/crop-zones.ts#LEGUME_N_CREDIT_LB_AC` soybean 40; banked at harvest `src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion` (lines 617-642) and zoned `src/farmbench/engine/crop-zone-commit.ts#settleZonedHarvest` |
| Pollination spray adjacency | Partial | `src/farmbench/engine/bees.ts#bloomSprayHiveRisk` and `#pollinationSensitivity` exist and are surfaced by observability; the advisory does not block an order |

## Trace

`plant_field`/`harvest_field` -> dispatcher -> `createPlantingWorkOrder` -> `applyPlantCompletion` (soil class, pH-driven stand quality) -> agronomy tick `src/farmbench/engine/agronomy.ts#createAgronomySystem` -> `src/farmbench/engine/agronomy-field-weather.ts#settleFieldWeatherAndSoil` -> `src/farmbench/engine/soil.ts#updateSoilWithFlux` -> persisted `field.soil` -> harvest `applyHarvestCompletion` -> `soilGradingQualityFactor` -> lot quality/value -> `settledLotPriceCents`.

## Findings

- SBA-11 (Medium): the default zoned planting path ignores the field's soil class. `plantZone` hardcodes `soilClassMultiplier: 1`, so a soybean stand planted through zones can never price a poor or excellent soil class even though the whole-field path does.
- The +2% rotation credit and 40 lb/ac credit are genuinely consumed (see stage 03); the canola exclusion is deliberate (`LEGUME_QUALITY_CREDIT_INELIGIBLE_SUCCESSORS`).

## Notes

Zone soils exist (`field.zoneSoils`) and are used by zoned harvest nutrient settlement, but not by zoned planting yield potential. No runtime probe.
