# Stage 02 - Site and soil: best and worst ground (`winter_wheat`)

- **Verdict:** Partially functional
- **Evidence class:** source-verified; runtime **not re-probed**.
- **Prompt contract:** soil-class multiplier, `phQualityFactor`, `isTrafficable`, `soilTrafficabilityReason`, compaction, stone penalty, per-field rain/hail shown before commit; `MULCH_BONUS_CROPS` includes winter wheat and residue credit reaches soil; preceding wheat/small grain raises `rotationPathogenPressure`; favourable rotation returns quality; stubble changes residue handling; frost-heave/winterkill visible.

## Claimed behaviour

Autumn establishment should price soil fitness, trafficability and rotation memory, and overwintering risk should be visible.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Soil class (whole field) | Pass | `src/farmbench/engine/crop-completion.ts#applyPlantCompletion` -> `soilClassYieldMultiplier` -> `yieldPotential` |
| Soil class (zone path) | Fail | `src/farmbench/engine/crop-zones.ts#plantZone` hardcodes `soilClassMultiplier: 1` |
| pH quality | Pass | `src/farmbench/engine/soil.ts#phQualityFactor`; `src/farmbench/engine/soil-grading.ts#soilGradingQualityFactor` at harvest |
| Trafficability + reason | Pass | `src/farmbench/engine/soil.ts#isTrafficable`, `#soilTrafficabilityReason`; work orders refuse untrafficable fields |
| Compaction / stone | Pass | `soilGradingQualityFactor`; `stoneBruiseDockagePct` x `stoneDockageSensitivityForCrop` |
| Per-field weather | Pass | `src/farmbench/engine/weather.ts#fieldWeather`, `#hailDamageForField` |
| Mulch bonus | Pass | `src/farmbench/engine/timing-curves.ts#MULCH_BONUS_CROPS` includes `winter_wheat`; consumed in `applyPlantCompletion` via `establishmentBonusPct` |
| Rotation pathogen | Pass | `src/farmbench/engine/crop-quality.ts#ROTATION_PATHOGEN_HOST_GROUPS` puts winter wheat in `sorghum_small_grain` with sorghum/barley/oats/rye/spring wheat; `#rotationPathogenPressure`, `#refinedRotationQualityFactor` |
| Favourable rotation bonus | Pass | `refinedRotationQualityFactor` +2% after soybean/alfalfa/cover mix (live at `src/farmbench/engine/agronomy.ts` line 1992) |
| Stubble residue handling | Pass | `applyHarvestCompletion` stubble residue fraction; mulch carry via `#mulchCarryStateForField` (advisory) and harvest settlement |
| Winterkill / frost-heave visibility | Partial | frost kill gate `src/farmbench/engine/crop-kill-gates.ts#evaluateCropKillGates` and `hardinessThresholdC` persist stand failure; field status publishes stand/stage/quality, but a dedicated "winterkill percent" projection was not found |

## Trace

`plant_field` -> `createPlantingWorkOrder` -> `applyPlantCompletion` (soil class, seedbed, mulch) -> agronomy tick -> `settleFieldWeatherAndSoil` -> `updateSoilWithFlux` -> persisted soil -> kill gates (frost/drown/hail/drought/heat) -> harvest `applyHarvestCompletion` -> `soilGradingQualityFactor` -> lot.

## Findings

- WW-08 (Medium): zoned planting ignores soil class (`plantZone` hardcodes `soilClassMultiplier: 1`).

## Notes

The stubble flag is live at harvest residue accounting; the mulch bonus is live. No runtime probe.
