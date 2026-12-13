# Stage 03 - Nutrition: good and bad

**Verdict: Fully functional.** The 80 lb/ac reference, beta uptake, Liebig sufficiency, burn factors and harvest export run for canola, and the legume N credit is structurally absent.

## Claim under test

Reference N is 80 lb/ac; fertiliser, beta uptake and harvest export move N/P/K; low sufficiency reduces the N stress factor; export at 60 bu/ac debits the pool on the 50 lb/bu basis; canola receives no automatic legume N credit; over-application, stale lime, fall N on wet ground and a late top-dress are priced.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Reference N = 80 lb/ac | Present | `canola.json` `nitrogen_reference_lb_ac: 80`; read by N guidance, work-order planning and economics | source-verified |
| Fertiliser -> N/P/K | Live | `fertilizer.ts#fertilizerNutrientApplication`; unknown product ids rejected at the boundary | source-verified |
| Beta uptake and peak | Live | `nutrient-demand.ts#cropUptakeShapes.canola` ({N 3/3.5, P 3.8/2.5, K 2.5/4}); `cumulativeBetaUptake`/`betaUptakePeak` over the elapsed GDD interval | source-verified |
| Soil draw | Live | `crop-nutrients.ts#applyCropNutrientUptake` (min of demand and pool per nutrient) | source-verified |
| N stress factor | Live | `nitrogenStressFactor((uptake + fixation) / potential)` is the single N sufficiency writer | source-verified |
| Harvest export at 50 lb/bu | Live | `NUTRIENT_REMOVALS.canola` is per bushel (yieldUnit `bu`); `settleCropNutrientsAtHarvest` removes net export capped by the soil pool; the 50 lb/bu test weight is used where canola bushels convert to mass (`crop-completion.ts#BUSHEL_LB.canola = 50`) | source-verified |
| No automatic legume N credit | Live | `legumeNCreditForCrop('canola')` = 0; harvest credit is soybean-only; +2% rotation quality is explicitly ineligible for canola | source-verified |
| Denitrification / leaching | Live | `soil.ts#dailyDenitrificationLossKgHa`, `#nutrientMassBalance` in the agronomy flux pass | source-verified |
| Lime correction and staleness | Live | `applyLime`/`phQualityFactor`; `soil-grading.ts#limeStaleStatus` + `#limeStalenessYieldFactor` | source-verified |
| Late top-dress | Live | `nutrient-timing.ts#isTopDressPastCutoff`; `#splitNitrogenEfficacy` | source-verified |
| 80 lb/ac not replaced by a generic default | Met | The reference comes from the canola catalog row; the gross uptake baseline is a separate biological number (target 50 bu/ac, below the 60 bu/ac ceiling) | source-verified |

## Trace

- Tools: `fertilise_field`, `schedule_fertigation`, `get_nitrogen_guidance`, `get_crop_guide` -> `tools/registry-work-orders.ts#createFertilizerWorkOrder` -> `engine/crop-operations.ts#applyFertilizerWorkOrder` -> `applyNutrients`/`applyLime`.
- Growth: agronomy tick -> `applyCropNutrientUptake(soil, stand, gdd)`.
- Export: `applyHarvestCompletion`/`settleZonedHarvest` -> `settleCropNutrientsAtHarvest`.
- Persisted: `field.soil` pools, `stand.soilNutrientUptakeKgHa`; soil invariant in `assertStateInvariants`.
- Observation: `get_field_status.soil`, `get_nutrient_status`, N guidance.
- Ledger: input purchase cost only.
