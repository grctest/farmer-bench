# Stage 3 - Nutrition

## Verdict

**Fully functional.** N/P/K application, uptake, stress and harvest removal are all live and reconciled against the soil pool; no corn crop fixes its own nitrogen, and manure/lime follow the same soil path.

## Evidence matrix

| Gate | Evidence | Exact symbol | Class |
|---|---|---|---|
| Reference | Catalog `nitrogen_reference_lb_ac: 148`, `nitrogen_credit_lb_ac: null` (no automatic credit) | `src/farmbench/catalog/data/crops/corn.json` | source-verified |
| Application | Fertilizer tool resolves catalog product nutrients into kg/ha applied to the field | `src/farmbench/engine/fertilizer.ts#fertilizerNutrientApplication`, `src/farmbench/engine/crop-operations.ts` | source-verified |
| Uptake shape | Beta uptake curves give cumulative demand by thermal time | `src/farmbench/engine/nutrient-demand.ts#cumulativeBetaUptake`, `#betaUptakePeak` | source-verified |
| Daily uptake | The agronomy tick debits N/P/K from soil per stand demand | `src/farmbench/engine/agronomy.ts#applyCropNutrientUptake` (line 1405), `src/farmbench/engine/crop-nutrients.ts#applyCropNutrientUptake` | source-verified |
| N stress | N sufficiency maps through `nitrogenStressFactor`; fruit-set has a separate `nitrogenFruitSetFactor` at tassel | `src/farmbench/engine/crop-nutrients.ts` (lines 258-310) | source-verified |
| Harvest removal | Removal per bushel from the catalog profile is settled against the soil pool at harvest | `src/farmbench/engine/crop-completion-harvest.ts#settleCropNutrientsAtHarvest` | source-verified |
| Losses | Denitrification is computed in the soil water flux (wet, warm, anaerobic soil), and leaching/uptake draw the same pool | `src/farmbench/engine/soil.ts` (`dailyDenitrificationLossKgHa` at 598, `nutrientMassBalance`), `src/farmbench/engine/soil.ts#updateSoilWithFlux` | source-verified |
| No self-fixation | Corn has no legume fixation path; the soybean credit is banked only by a soybean harvest | `src/farmbench/engine/crop-completion-harvest.ts` (`legumeCreditLbAc`) | source-verified |
| Lime/pH | Lime changes soil pH, which changes `phQualityFactor` | `src/farmbench/engine/soil-amendments.ts`, `src/farmbench/engine/agronomy.ts` | source-verified |
| Observable | Soil test and field status publish nutrients, pH and recommendations; denitrification and WFPS are reported with an alert | `src/farmbench/engine/observe-views.ts`, `src/farmbench/engine/observe-alerts.ts` | source-verified |

## Trace

Fertility is a mass balance, not a score: fertilizer adds kg/ha, the stand takes up through a stage-shaped curve, wet soil denitrifies, and harvest removes grain nutrients from the same pool. N stress reduces daily quality and tassel fruit set, so an under-fertilized corn crop loses yield twice (vegetative and reproductive). Over-application is not free: excess N stays in the pool and is exposed to denitrification and leaching, and it feeds lodging risk from excess nitrogen.

## Findings

None specific to this stage.
