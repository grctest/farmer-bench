# Stage 03 - Nutrition: good and bad (`soybean`)

- **Verdict:** Partially functional
- **Evidence class:** source-verified; runtime **not re-probed**.
- **Prompt contract:** reference N 30 lb/ac with a 40 lb/ac legume credit, applied only when agronomically correct; `fertilizerNutrientApplication`, `cumulativeBetaUptake`/`betaUptakePeak`, `applyCropNutrientUptake`, `settleCropNutrientsAtHarvest` move N/P/K; `nitrogenStressFactor` falls with low sufficiency; 70 bu/ac grain export debits the pool; heavy N suppresses nodulation; fall N on wet ground denitrifies/leaches.

## Claimed behaviour

Soybean should demand relatively little fertilizer N because 60% of its N demand is fixed biologically; fixation should fall when soil N is abundant; P/K uptake should follow a beta curve; harvest should export the N actually removed and bank a 40 lb/ac credit for the successor.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Reference N / credit | Pass | `soybean.json` `nitrogen_reference_lb_ac: 30`, `nitrogen_credit_lb_ac: 40`; `src/farmbench/engine/crop-zones.ts#LEGUME_N_CREDIT_LB_AC` mirrors 40 |
| Nitrogen guidance | Pass | `src/farmbench/engine/nutrient-recommendations.ts#soybeanNitrogenGuidance`, `#SOYBEAN_NITROGEN_CREDIT_BAND` (30-50) |
| Fertilizer conversion | Pass | `src/farmbench/engine/fertilizer.ts#fertilizerNutrientApplication`, `#isFertilizerProductId`; unknown product rejected at tool boundary |
| Beta uptake | Pass | `src/farmbench/engine/nutrient-demand.ts#cumulativeBetaUptake`, `#betaUptakePeak`, `#cropUptakeShapes` (soybean N 4/2.5, P 4.2/2.1, K 3.2/3.2) |
| Fixation fraction | Partial | `src/farmbench/engine/nutrient-demand.ts#cropUptakeBaseline` soybean N 252 kg/ha at 60 bu, `biologicalNitrogenFixationFraction: 0.6`; `#cropNitrogenFixationFraction` suppression is gated on `returnsToOrganicPoolAtTermination === true` (line 539-549), a flag only `cover_mix` sets -> soybean is always 0.6 |
| Uptake applied | Pass | `src/farmbench/engine/crop-nutrients.ts#applyCropNutrientUptake` (called from agronomy), fixation subtracted from soil demand (line 247), Liebig `min` sufficiency |
| N stress factor | Pass | `src/farmbench/engine/yield.ts#nitrogenStressFactor` used for the N sufficiency channel in `applyCropNutrientUptake` |
| Harvest export | Pass | `src/farmbench/engine/crop-nutrients.ts#settleCropNutrientsAtHarvest`; `NUTRIENT_REMOVALS.soybean` 0.5/0.8/1.3 lb per bu; capped by soil pool |
| 40 lb credit banked | Pass | `applyHarvestCompletion` lines 617-642, only when previous crop was not soybean; half nitrate/half ammonium preserves the N invariant |
| Denitrification / leaching | Pass | `src/farmbench/engine/soil.ts#dailyDenitrificationLossKgHa`, `#nutrientMassBalance`; fall-N retention `src/farmbench/engine/nutrient-timing.ts#wetSpringRetention` |

## Trace

`fertilise_field`/`plant_field` -> `createPlantingWorkOrder`/`createFertilizerWorkOrder` -> `src/farmbench/engine/crop-operations.ts#applyFertilizerWorkOrder` -> `src/farmbench/engine/fertilizer.ts#fertilizerNutrientApplication` -> `src/farmbench/engine/soil.ts#applyNutrients` -> agronomy `applyCropNutrientUptake` -> `nutrient-demands` beta CDF -> soil pools -> harvest `settleCropNutrientsAtHarvest` -> 40 lb/ac credit -> persisted soil -> next crop.

## Findings

- SBA-02 (Medium): soybean nodulation is never suppressed by high soil N. The documented "legumes fix less when plant-available N is abundant" rule exists in `cropNitrogenFixationFraction` but is unreachable for soybean because the guard also requires `returnsToOrganicPoolAtTermination`, which soybean does not set. A 200 lb/ac N application therefore leaves the 0.6 fixation credit intact.
- Positive context: the 40 lb/ac credit is not a generic oilseed bonus. It is banked by `applyHarvestCompletion` only for `crop.id === 'soybean'` and only when the last recorded crop was not soybean, and the fallback table is consulted only if the catalog value is null.

## Notes

Soybean's uptake baseline targets 60 bu/ac while its ceiling is 70; yield scaling above 60 bu/ac raises gross demand proportionally (`cropNutrientYieldScale`). Harvest export is removal-based, not baseline-based, so this is not a double count. No runtime probe.
