# Stage 03 - Nutrition: good and bad (`sorghum`)

- **Verdict:** Fully functional
- **Evidence class:** source-verified; runtime **not re-probed**.
- **Prompt contract:** reference N 100 lb/ac; `fertilizerNutrientApplication`, `cumulativeBetaUptake`/`betaUptakePeak`, `applyCropNutrientUptake`, `settleCropNutrientsAtHarvest` move N/P/K; `nitrogenStressFactor` falls; 110 bu/ac export debits the pool at 56 lb/bu; over-application, stale lime, fall N on wet ground, late top-dress; 100 not replaced by a generic row-crop default; dryland plan does not over-apply N relative to the flatter yield response.

## Claimed behaviour

Sorghum should receive its catalog 100 lb/ac reference, draw nutrients on a broad beta curve, and export at harvest.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| 100 lb/ac reference | Pass | `sorghum.json` `nitrogen_reference_lb_ac: 100`; `src/farmbench/engine/nutrient-recommendations.ts#SMALL_GRAIN_N_CROPS` includes `sorghum`; `#smallGrainNitrogenRecommendation` publishes reference 100 with a 60/40 split |
| Recommendation callers | Pass | `src/farmbench/tools/registry/observability.ts` (line 2275), `src/farmbench/tools/registry-work-orders.ts` (line 1517) |
| Fertilizer conversion | Pass | `src/farmbench/engine/fertilizer.ts#fertilizerNutrientApplication`, `#isFertilizerProductId` |
| Beta uptake | Pass | `src/farmbench/engine/nutrient-demand.ts#cumulativeBetaUptake`, `#betaUptakePeak`; sorghum shapes N 4.2/3.0, P 4.1/2.4, K 3.2/3.8 (broad, flat N curve) |
| Uptake applied | Pass | `src/farmbench/engine/crop-nutrients.ts#applyCropNutrientUptake`, Liebig sufficiency |
| N stress | Pass | `src/farmbench/engine/yield.ts#nitrogenStressFactor` |
| Harvest export | Pass | `src/farmbench/engine/crop-nutrients.ts#settleCropNutrientsAtHarvest`; `NUTRIENT_REMOVALS.sorghum` 0.8/0.45/0.3 lb per bu, capped by soil pool |
| Split / timing | Pass | `src/farmbench/engine/nutrient-timing.ts#splitNitrogenEfficacy`, `#isTopDressPastCutoff` |
| Fall N risk | Pass | `src/farmbench/engine/soil.ts#dailyDenitrificationLossKgHa`, `#nutrientMassBalance`; `nutrient-timing.ts#wetSpringRetention` |
| Lime | Pass | `src/farmbench/engine/soil.ts#applyLime`; `soil-grading.ts#limeStaleStatus` |

## Trace

`fertilise_field` -> `createFertilizerWorkOrder` -> `src/farmbench/engine/crop-operations.ts#applyFertilizerWorkOrder` -> `fertilizerNutrientApplication` -> `soil.ts#applyNutrients` -> agronomy `applyCropNutrientUptake` -> beta CDF -> soil pools -> harvest `settleCropNutrientsAtHarvest`.

## Findings

- SG-08 (Low): the sorghum uptake baseline targets 120 bu/ac (`UPTAKE_BASELINES.sorghum.targetYield`), above the 110 bu/ac catalog ceiling, so the ceiling implies a 0.917 yield scale. Calibration mismatch only; export is removal-based and pool-capped.

## Notes

The broad sorghum N shape (alpha 4.2, beta 3.0) spreads demand across grain fill rather than a corn-like VT peak, consistent with the drought-tolerant design note. No runtime probe.
