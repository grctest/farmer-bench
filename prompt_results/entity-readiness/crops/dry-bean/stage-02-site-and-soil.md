# Stage 02 - Site and soil: best and worst ground

**Verdict: Fully functional.** Soil class, pH, trafficability, compaction, stones, microclimate and the three-year rotation all reach the dry-bean path, and the shared Sclerotinia pressure with sunflower is live.

## Claim under test

Warm, well-drained, trafficable ground; worst is waterlogged, crusted, compacted, shallow or stony with poor pH and a frost-pocket/hail microclimate. Soil class, pH, trafficability, compaction, stone, frost pocket and per-field rain/hail must be read before committing; rotation interval 3 must be enforced; `rotationPathogenPressure` must rise after sunflower; a preceding soybean/alfalfa/cover should return credit and quality bonus.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Soil-class multiplier | Live | `soil-grading.ts#soilClassYieldMultiplier` -> `yieldPotential` | source-verified |
| pH sufficiency | Live | `soil.ts#phQualityFactor` in agronomy nutrient quality | source-verified |
| Trafficability + reason | Live | `soil.ts#isTrafficable` gates GDD; `#soilTrafficabilityReason` in `get_field_status` | source-verified |
| Compaction | Live | `field.compaction` -> `soilGradingQualityFactor`, spatial kernels, slow Night relief | source-verified |
| Stone penalty | Live | `stoneDamageProbability`; dry bean is not stone-special-cased, so the default grain sensitivity applies; `stoneLoad` published | source-verified |
| Frost pocket / hail | Live | `frostPocketOffsetForProfile`, `hailSwathForDay` | source-verified |
| Rotation interval 3 | Priced | `crop-quality.ts#ROTATION_INTERVAL_YEARS.dry_bean = 3`; `rotationAcceptance` penalty; consecutive-crop penalty | source-verified |
| Sunflower-borne Sclerotinia | Live | `ROTATION_PATHOGEN_HOST_GROUPS` maps dry_bean and sunflower to `sclerotinia`; `rotationPathogenPressure(field.fieldHistory, 'dry_bean')` counts a prior sunflower; `refinedRotationQualityFactor` multiplies `1 - 0.08 x pressure`; published as `get_field_status.rotationPathogenPressure` | source-verified |
| Rotating away reduces pressure | Live | The host-group walk uses years-since-host against the interval, so a non-host predecessor lowers pressure. This is a derived read, not a caller label | source-verified |
| Legume predecessor credit | Live | `rotationQualityCreditEligibleSuccessor('dry_bean')` is true; a preceding soybean/alfalfa/cover gives the +2% quality leg | source-verified |
| Legume N credit as successor | Not applicable | The N credit is banked by the harvested crop, not read from history at planting; dry bean as a legume itself does not bank one (DRY-10) | source-verified |

## Trace

- Agronomy: `createAgronomySystem` -> `settleFieldWeatherAndSoil` -> quality sample -> `advanceCropStandTick`.
- Planting: `applyPlantCompletion` -> `yieldPotential` and `refinedRotationQualityFactor` via management quality.
- Persisted: `field.soil`, `field.compaction`, `field.stoneLoad`, `field.fieldHistory`; validated by `assertStateInvariants`.
- Observation: `get_field_status.rotationPathogenPressure`, `sclerotiniaPressure` (dry bean), soil rows.
