# Stage 02 - Site and soil: best and worst ground (`oats`)

- **Verdict:** Partially functional
- **Evidence class:** source-verified; runtime **not re-probed**.
- **Prompt contract:** soil-class multiplier, `phQualityFactor`, `isTrafficable`, `soilTrafficabilityReason`, compaction, stone penalty, per-field rain/hail shown before commit; `MULCH_BONUS_CROPS` includes oats and residue credit reaches soil; preceding small grain raises `rotationPathogenPressure`, favourable rotation returns quality; stubble residue; 4.4 C base makes oats viable on cooler sites and is reflected in field status.

## Claimed behaviour

Oats should be evaluated on its actual ground with cool-season advantage visible, and rotation memory should price a small-grain sequence.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Soil class (whole field) | Pass | `src/farmbench/engine/crop-completion.ts#applyPlantCompletion` -> `soilClassYieldMultiplier` -> `src/farmbench/engine/yield.ts#yieldPotential` |
| Soil class (zone path) | Fail | `src/farmbench/engine/crop-zones.ts#plantZone` hardcodes `soilClassMultiplier: 1` (lines 516, 559) |
| pH quality | Pass | `src/farmbench/engine/soil.ts#phQualityFactor`; `src/farmbench/engine/soil-grading.ts#soilGradingQualityFactor` |
| Trafficability + reason | Pass | `src/farmbench/engine/soil.ts#isTrafficable`, `#soilTrafficabilityReason`; work orders refuse untrafficable fields |
| Compaction / stone | Pass | `soilGradingQualityFactor`; stone bruise dockage at harvest |
| Per-field weather | Pass | `src/farmbench/engine/weather.ts#fieldWeather`, `#hailDamageForField` |
| Mulch bonus | Pass | `src/farmbench/engine/timing-curves.ts#MULCH_BONUS_CROPS` includes `oats`; consumed by `applyPlantCompletion` via `establishmentBonusPct` |
| Rotation pathogen | Pass | `src/farmbench/engine/crop-quality.ts#ROTATION_PATHOGEN_HOST_GROUPS` oats -> `sorghum_small_grain`; `#rotationPathogenPressure`, `#refinedRotationQualityFactor` |
| Favourable rotation | Pass | `refinedRotationQualityFactor` +2% after soybean/alfalfa/cover mix |
| Stubble residue | Pass | stubble residue fraction at harvest |
| 4.4 C base visible | Pass | `oats.json` base 4.4; `gddForDay` uses the stand base; `get_crop_guide` publishes the GDD block |

## Trace

`plant_field` -> `createPlantingWorkOrder` -> `applyPlantCompletion` (soil class, seedbed, mulch) -> agronomy tick -> `settleFieldWeatherAndSoil` -> `updateSoilWithFlux` -> persisted soil -> harvest `applyHarvestCompletion` -> `soilGradingQualityFactor` -> lot quality/value.

## Findings

- OA-05 (Medium): zoned planting ignores soil class.

## Notes

Cool-season viability is biological: a lower base temperature accrues more GDD on cool days than corn would, because `gddForDay` uses the stand's own base/upper. No runtime probe.
