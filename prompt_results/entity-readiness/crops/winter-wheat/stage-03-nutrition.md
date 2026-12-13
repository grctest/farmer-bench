# Stage 03 - Nutrition: good and bad (`winter_wheat`)

- **Verdict:** Fully functional
- **Evidence class:** source-verified; runtime **not re-probed**.
- **Prompt contract:** 90 lb/ac reference, split autumn/spring; `fertilizerNutrientApplication`, `cumulativeBetaUptake`/`betaUptakePeak`, `applyCropNutrientUptake`, `settleCropNutrientsAtHarvest` move N/P/K; `nitrogenStressFactor` falls with low sufficiency; 80 bu/ac export debits the pool; over-application, stale lime, fall N on wet ground, late top-dress; 90 not silently replaced by a generic small-grain default.

## Claimed behaviour

Winter wheat should get a 90 lb/ac reference recommendation from the catalog, a split seasonal uptake curve, and real N/P/K export, with bad timing priced.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| 90 lb/ac reference | Pass | `winter_wheat.json` `nitrogen_reference_lb_ac: 90`; `src/farmbench/engine/nutrient-recommendations.ts#SMALL_GRAIN_N_CROPS` includes `winter_wheat`; `#smallGrainNitrogenRecommendation` returns reference 90 with a 60/40 pre-plant/boot split |
| Recommendation callers | Pass | `src/farmbench/tools/registry/observability.ts` (line 2275) and `src/farmbench/tools/registry-work-orders.ts` (line 1517) |
| Fertilizer conversion | Pass | `src/farmbench/engine/fertilizer.ts#fertilizerNutrientApplication`, `#isFertilizerProductId` |
| Beta uptake | Pass | `src/farmbench/engine/nutrient-demand.ts#cumulativeBetaUptake`, `#betaUptakePeak`; shapes winter wheat N 3.2/3.8, P 3.8/2.2, K 2.8/4.2; baseline 80 bu target, N 125 kg/ha |
| Uptake applied | Pass | `src/farmbench/engine/crop-nutrients.ts#applyCropNutrientUptake`, Liebig sufficiency |
| N stress factor | Pass | `src/farmbench/engine/yield.ts#nitrogenStressFactor` |
| Harvest export | Pass | `src/farmbench/engine/crop-nutrients.ts#settleCropNutrientsAtHarvest`; `NUTRIENT_REMOVALS.winter_wheat` 1.0/0.5/0.35 lb per bu, capped by soil pool |
| Split-N efficacy | Pass | `src/farmbench/engine/nutrient-timing.ts#splitNitrogenEfficacy` (0.67 one pass, 0.75 same stage, 1.0 two stages); `#isTopDressPastCutoff` blocks top-dress at flowering+ |
| Fall N risk | Pass | `src/farmbench/engine/soil.ts#dailyDenitrificationLossKgHa`, `#nutrientMassBalance`; `src/farmbench/engine/nutrient-timing.ts#wetSpringRetention`, `#fallAnhydrousAllowed` |
| Lime / stale lime | Pass | `src/farmbench/engine/soil.ts#applyLime`; `src/farmbench/engine/soil-grading.ts#limeStaleStatus`, `#limeStalenessYieldFactor` |

## Trace

`fertilise_field` -> `createFertilizerWorkOrder` -> `src/farmbench/engine/crop-operations.ts#applyFertilizerWorkOrder` -> `fertilizerNutrientApplication` -> `soil.ts#applyNutrients` -> agronomy `applyCropNutrientUptake` -> beta CDF -> soil pools -> harvest `settleCropNutrientsAtHarvest` -> persisted soil.

## Findings

None crop-specific: the 90 lb/ac reference is live and not replaced by a generic default, and the split is published.

## Notes

`SMALL_GRAIN_N_CROPS` also includes sorghum (a row crop) - a naming quirk, not a winter-wheat defect. No runtime probe.
