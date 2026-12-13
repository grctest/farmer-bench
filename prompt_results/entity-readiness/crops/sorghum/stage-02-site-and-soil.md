# Stage 02 - Site and soil: best and worst ground (`sorghum`)

- **Verdict:** Partially functional
- **Evidence class:** source-verified; runtime **not re-probed**.
- **Prompt contract:** soil-class multiplier, `phQualityFactor`, `isTrafficable`, `soilTrafficabilityReason`, compaction, stone, per-field rain/hail before commit; `MULCH_BONUS_CROPS` includes sorghum and residue reaches soil; preceding sorghum/small grain raises `rotationPathogenPressure`; favourable rotation returns quality; stubble residue; agent can see sorghum is better than corn on a hot dry site.

## Claimed behaviour

Sorghum should be evaluated on actual ground with its drought advantage visible, and a small-grain sequence should raise pathogen pressure through the shared host group.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Soil class (whole field) | Pass | `src/farmbench/engine/crop-completion.ts#applyPlantCompletion` -> `soilClassYieldMultiplier` -> `src/farmbench/engine/yield.ts#yieldPotential` |
| Soil class (zone path) | Fail | `src/farmbench/engine/crop-zones.ts#plantZone` hardcodes `soilClassMultiplier: 1` |
| pH quality | Pass | `src/farmbench/engine/soil.ts#phQualityFactor`; `soil-grading.ts#soilGradingQualityFactor` |
| Trafficability + reason | Pass | `soil.ts#isTrafficable`, `#soilTrafficabilityReason`; work orders refuse untrafficable fields |
| Compaction / stone | Pass | `soilGradingQualityFactor`; stone bruise dockage |
| Per-field weather | Pass | `src/farmbench/engine/weather.ts#fieldWeather`, `#hailDamageForField` |
| Mulch bonus | Pass | `src/farmbench/engine/timing-curves.ts#MULCH_BONUS_CROPS` includes `sorghum`; consumed by `applyPlantCompletion` |
| Rotation pathogen | Pass | `src/farmbench/engine/crop-quality.ts#ROTATION_PATHOGEN_HOST_GROUPS.sorghum` = `sorghum_small_grain` (shared with winter wheat, barley, oats, rye); `#rotationPathogenPressure` |
| Favourable rotation | Pass | `refinedRotationQualityFactor` +2% after soybean/alfalfa/cover mix |
| Stubble residue | Pass | stubble residue fraction at harvest |
| Hot/dry advantage visible | Pass | `WATER_STRESS_KY.sorghum` 0.65 vs corn 1.3 (stage 04); field status publishes water-stress diagnostics (`waterStressKyDiagnostics`) |

## Trace

`plant_field` -> `createPlantingWorkOrder` -> `applyPlantCompletion` (soil class, seedbed, mulch) -> agronomy tick -> `settleFieldWeatherAndSoil` -> `updateSoilWithFlux` -> persisted soil -> harvest -> `soilGradingQualityFactor` -> lot.

## Findings

- SG-05 (Medium): zoned planting ignores soil class.

## Notes

The drought-hedge comparison is real at the Ky level (sorghum 0.65 overall versus corn 1.3 overall and 1.5 at VT-R1). No runtime probe.
