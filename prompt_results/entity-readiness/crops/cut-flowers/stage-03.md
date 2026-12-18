# Stage 3 — Nutrition: good and bad across four cuts

**Result: fully functional.** Gates E/R/X/F/O/S/P pass.

## Trace

| Layer | Current evidence |
|---|---|
| Public tool / action | `fertilise_field` (`tools/registry/field-work.ts`), `variable_rate_apply`, `apply_manure`, `recommend_lime`, `get_field_status`, `get_crop_guide`. |
| Exposed / schema | Registered once; caller rate/product/price keys are validated or echoed ignored; product ids checked against the label register. |
| Reachable | `applyPlantCompletion` requires a crop with a published nutrient profile; flower profiles exist in `nutrient-demand.ts` (`cut_flowers` rows at 113, 279, 384) and `crop-nutrients.ts#settleCropNutrientsAtHarvest` has a flower removal profile. |
| Handler / engine | `fertilizer.ts#fertilizerNutrientApplication` converts product rates to N/P/K; `soil.ts#applyNutrients/#applyLime` mutate pools; `nutrient-demand.ts#cropUptakeShapes/#cumulativeBetaUptake/#betaUptakePeak` spread demand over thermal time; `crop-nutrients.ts#applyCropNutrientUptake` (live in `agronomy.ts#1433`) draws Liebig-min sufficiency with burn factors and fruit-set. |
| Per-cut settlement | `crop-completion.ts#applyFlowerHarvestCompletion` converts bunch yield to pounds via `flower-contract.ts#flowerBunchesToPounds` (line 1571) and calls `settleCropNutrientsAtHarvest` at **each** cut (line 1572), debiting net removal and returning residue; the stand's in-season uptake pool is reset on a non-final cut (line 1638). |
| Scheduler / Night | `agronomy.ts#createAgronomySystem` applies uptake per tick; `soil.ts#dailyDenitrificationLossKgHa/#nitrateCreditDecay` and `nutrient-timing.ts#fallAnhydrousAllowed/#splitNitrogenEfficacy/#wetSpringRetention` price bad timing on the same pools. |
| Persisted state / invariants | `field.soil.nitrateNitrogenKgHa`, `ammoniumNitrogenKgHa`, `activeOrganicNitrogenKgHa`, P/K pools, `stand.soilNutrientUptakeKgHa`; `nutrientMassBalance` reconciles; `assertStateInvariants` checks finite/bounded pools. |
| Observation / alert | `get_field_status` publishes N/P/K pools, sufficiency, split-N advice and the `harvestExplainView` limiter block; `splitNStagingNotes` warns `single_pass_upfront:leaching_before_peak_demand`; lime staleness alerted with enabling tool. |
| Ledger / NAV | Fertilizer/lime post `crop_protection`/`soil_amendment` debits; NAV reads soil and inventory through `scoring.ts#computeNav`. |
| Evidence | **source-verified**. |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| N/P/K move into the stand | `fertilizer.ts#fertilizerNutrientApplication`, `soil.ts#applyNutrients`, `crop-nutrients.ts#applyCropNutrientUptake` (agronomy.ts#1433) | source-verified |
| Beta uptake spread over GDD, not flat | `nutrient-demand.ts#cumulativeBetaUptake/#betaUptakePeak/#cropUptakeShapes` | source-verified |
| Removal debited at every cut, not season end | `crop-completion.ts#applyFlowerHarvestCompletion` (settleCropNutrientsAtHarvest at 1572; reset at 1638) | source-verified |
| Bunch→pound keeps mass paths off the sale unit | `flower-contract.ts#flowerBunchesToPounds`, used at crop-completion.ts#1571 | source-verified |
| Unknown crop throws instead of zero export | `crop-nutrients.ts#200/#341`, `nutrient-demand.ts` `cropUptakeShapes`/`cropUptakeBaseline` return null for unsupported crops | source-verified |
| Bad timing leaks / no-N substitution guarded | `soil.ts#dailyDenitrificationLossKgHa`, `nutrient-timing.ts#fallAnhydrousAllowed/#splitNitrogenEfficacy`, `registry-work-orders.ts#createFertilizerWorkOrder` rate ceiling; `nutrient-recommendations.ts#soybeanNitrogenGuidance` returns null (not zero) | source-verified |
| Manure setbacks respected | `tools/registry/manure.ts#manureToolEntries` (setback/winter rules) | source-verified |

No open finding in this stage. The prompt's "no N silently substituted for a genuine
flower feed" guard holds because flower crops have their own uptake/removal profiles;
the `null` "no routine N" case belongs to soybeans, not `cut_flowers`.
