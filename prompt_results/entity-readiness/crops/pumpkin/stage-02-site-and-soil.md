# Stage 02 - Site and soil: best and worst ground

**Verdict: Fully functional.** Soil class, pH, trafficability, compaction, stones, frost-pocket/hail variation and the two-year rotation all reach the pumpkin path, and both sides of the legume boundary are correct (quality credit applies, N credit does not).

## Claim under test

Pumpkins want warm, well-drained, trafficable ground with no compaction or stone ceiling; worst is waterlogged, crusted, compacted, shallow or stony ground with poor pH and a frost-pocket/hail-swath microclimate. Soil class, pH, trafficability, compaction, stone and per-field weather must be read before committing; rotation interval 2 must penalise a preceding pumpkin; a preceding soybean/alfalfa/cover crop should return the legume N credit and rotation quality bonus; and a bloom-time spray should reveal a downwind apiary or sensitive neighbour.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Soil-class multiplier | Live | `soil-grading.ts#soilClassYieldMultiplier` -> `yieldPotential` | source-verified |
| pH sufficiency | Live | `soil.ts#phQualityFactor` in agronomy nutrient quality | source-verified |
| Trafficability + reason | Live | `soil.ts#isTrafficable` gates GDD; `#soilTrafficabilityReason` in `get_field_status` | source-verified |
| Compaction | Live | `field.compaction` -> `soilGradingQualityFactor`, spatial kernels; slow relief at Night | source-verified |
| Stone penalty | Live | `stoneDamageProbability` with 0.7x oilseed sensitivity; `stoneLoad` published | source-verified |
| Frost pocket / hail swath | Live | `weather.ts#frostPocketOffsetForProfile`, `hailSwathForDay`; per-field microclimate settled in `settleFieldWeatherAndSoil` | source-verified |
| Rotation interval 2 | Priced | `crop-quality.ts#ROTATION_INTERVAL_YEARS.pumpkin = 2`; `rotationAcceptance` penalty; consecutive-crop penalty | source-verified |
| Preceding pumpkin penalised | Live | Same-crop interval pressure through `rotationPathogenPressure` | source-verified |
| Legume N credit | Not at harvest; rotation quality yes | `legumeNCreditForCrop('pumpkin')` = 0 and harvest credit is soybean-only; but `rotationQualityCreditEligibleSuccessor('pumpkin')` is true (only canola is excluded), so a soybean/alfalfa/cover predecessor gives the +2% quality credit | source-verified |
| Bloom spray / apiary or neighbour visibility | Partial | `get_field_status.pollination.bloomSprayHiveRisk` at flowering and `beeHazardYieldFactor` at harvest; label checks price pollinator hazards and drift complaints price downwind neighbours. There is no explicit "downwind apiary" map read - hives are farm-wide. See PUM-04 | source-verified |

## Trace

- Agronomy: `createAgronomySystem` -> `settleFieldWeatherAndSoil` -> quality sample (`phQualityFactor`, `refinedRotationQualityFactor`) -> `advanceCropStandTick`.
- Planting: `applyPlantCompletion` -> `yieldPotential`.
- Persisted: `field.soil`, `field.compaction`, `field.stoneLoad`, `field.fieldHistory`; validated by `assertStateInvariants`.
- Observation: `get_field_status` soil/compaction/stone/trafficability/rotation rows.
- Ledger/NAV: indirect through yield and harvest.

## Notes

- Pumpkins are not in a pathogen host group, so rotation pressure is same-crop only; no cross-host inoculum is modelled.
