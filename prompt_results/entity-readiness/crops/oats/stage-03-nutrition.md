# Stage 03 - Nutrition: good and bad (`oats`)

- **Verdict:** Fully functional
- **Evidence class:** source-verified; runtime **not re-probed**.
- **Prompt contract:** 60 lb/ac reference; `fertilizerNutrientApplication`, `cumulativeBetaUptake`/`betaUptakePeak`, `applyCropNutrientUptake`, `settleCropNutrientsAtHarvest` move N/P/K; `nitrogenStressFactor` falls; 90 bu/ac export debits the pool at 32 lb/bu; over-application, stale lime, fall N on wet ground, late top-dress; 60 not replaced by a generic small-grain default; nurse-crop N not accidentally retained.

## Claimed behaviour

Oats should receive its catalog 60 lb/ac reference through the small-grain recommendation, draw N/P/K on a beta curve, and export nutrients at harvest.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| 60 lb/ac reference | Pass | `oats.json` `nitrogen_reference_lb_ac: 60`; `src/farmbench/engine/nutrient-recommendations.ts#SMALL_GRAIN_N_CROPS` includes `oats`; `#smallGrainNitrogenRecommendation` publishes reference 60, 60/40 split |
| Recommendation callers | Pass | `src/farmbench/tools/registry/observability.ts` (line 2275), `src/farmbench/tools/registry-work-orders.ts` (line 1517) |
| Fertilizer conversion | Pass | `src/farmbench/engine/fertilizer.ts#fertilizerNutrientApplication`, `#isFertilizerProductId` |
| Beta uptake | Pass | `src/farmbench/engine/nutrient-demand.ts#cumulativeBetaUptake`, `#betaUptakePeak`; oats shapes N 3.1/3.7, P 3.7/2.3, K 2.7/4.1 |
| Uptake applied | Pass | `src/farmbench/engine/crop-nutrients.ts#applyCropNutrientUptake`, Liebig sufficiency |
| N stress | Pass | `src/farmbench/engine/yield.ts#nitrogenStressFactor` |
| Harvest export | Pass | `src/farmbench/engine/crop-nutrients.ts#settleCropNutrientsAtHarvest`; `NUTRIENT_REMOVALS.oats` 0.7/0.35/0.3 lb per bu, capped by soil pool |
| Split / timing | Pass | `src/farmbench/engine/nutrient-timing.ts#splitNitrogenEfficacy`, `#isTopDressPastCutoff` |
| Fall N risk | Pass | `src/farmbench/engine/soil.ts#dailyDenitrificationLossKgHa`, `#nutrientMassBalance`; `nutrient-timing.ts#wetSpringRetention` |
| Lime | Pass | `src/farmbench/engine/soil.ts#applyLime`; `soil-grading.ts#limeStaleStatus` |
| Nurse-crop N | Partial | `intercropping` credit is banked on termination (`terminateIntercrop`); no oats-specific double-count was found, but the interaction is generic |

## Trace

`fertilise_field` -> `createFertilizerWorkOrder` -> `src/farmbench/engine/crop-operations.ts#applyFertilizerWorkOrder` -> `fertilizerNutrientApplication` -> `soil.ts#applyNutrients` -> agronomy `applyCropNutrientUptake` -> beta CDF -> soil pools -> harvest `settleCropNutrientsAtHarvest`.

## Findings

- OA-10 (Low): the oats uptake baseline targets 100 bu/ac (`UPTAKE_BASELINES.oats.targetYield`), above the 90 bu/ac catalog ceiling, so at the ceiling the effective uptake scale is 0.9. This is a calibration mismatch, not an overdraw: harvest export is removal-based and capped by the soil pool.

## Notes

The prompt's 32 lb/bu test weight matters for bushel accounting, but nutrient removal is per harvested bushel, so it is unit-consistent. No runtime probe.
