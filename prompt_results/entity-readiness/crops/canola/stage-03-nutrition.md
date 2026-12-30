# 3. Nutrition: good and bad

## Scope

80 lb/ac reference N, `fertilizerNutrientApplication`, `cumulativeBetaUptake`/`betaUptakePeak`, `applyCropNutrientUptake`, `settleCropNutrientsAtHarvest`, `nitrogenStressFactor`, 50 lb/bu export basis, no legume N credit, and the 80 lb/ac reference not being replaced by a generic oilseed default.

## Run identity

Seed `1`, ruleset `standard`, 40-acre `F-001`, 365 days. Source-verified only.

## Evidence matrix

| Gate | Public tool / action | Registration / availability | Handler → engine | Persisted state / observation | Settlement | Evidence |
|---|---|---|---|---|---|---|
| N reference | `get_crop_guide`, `get_nutrient_status` | phase `*` | `observability.ts` publishes `nitrogenReferenceLbAc: 80` from catalog | `nitrogen_reference_lb_ac: 80` | no generic default | source-verified |
| Product-to-nutrient | `fertilise_field` `product_id` + `rate_lb_ac` | `M/A/E` | `fertilizer.ts#fertilizerNutrientApplication`; `isFertilizerProductId` validates | `field.soil` applied pools; `nutrientMassBalance` | crop levy debit in ledger | source-verified |
| Uptake shape | agronomy tick | automatic | `nutrient-demand.ts#cumulativeBetaUptake` / `betaUptakePeak` (canola N alpha 3 / beta 3.5); `crop-nutrients.ts#applyCropNutrientUptake` | `stand.soilNutrientUptakeKgHa`; daily quality | `nitrogenStressFactor` feeds `yieldPotential` | source-verified |
| Sufficiency stress | `get_field_status`, `get_nutrient_status` | observation | `soil.ts#nutrientSufficiency` Liebig min; `yield.ts#nitrogenStressFactor` | `stand.qualityHistory` N channel | yield factor | source-verified |
| Harvest export | harvest completion | harvest | `crop-nutrients.ts#settleCropNutrientsAtHarvest`; canola removal 1.6 lb N/bu, 0.7 P2O5, 0.5 K2O | soil pool debited (capped) with residues returned | no extra ledger line (yield/cost basis) | source-verified |
| 50 lb/bu basis | `core/units.ts#BUSHEL_WEIGHT_POUNDS` | units | canola 50 lb/bu; nutrient export per bushel; test weight band 50 lb | lot `testWeight` | value/grade | source-verified |
| Legume N credit | none for canola | n/a | `crop-zones.ts#legumeNCreditForCrop` returns 0 for canola; soybean harvest banks its own credit into soil (by design) | no canola-specific bonus; `field.fieldHistory` | `initialQuality` no +2% | source-verified |
| Bad-practice losses | `get_field_status`, `get_field_status.nutrientAdvice` | observation | `soil.ts#dailyDenitrificationLossKgHa`; `nutrientMassBalance`; lime staleness in `soil-grading.ts` | soil pools/logs | yield/quality drag | source-verified |
| Burn / over-application | `fertilise_field` | `M/A/E` | `spatial-nutrients-spray-health.ts#burnFactorsForSoil` | soil N > 1.4× demand → burn | yield loss | source-verified |

## Trace

`fertilise_field` converts a validated catalog product rate into N/P/K and posts the input debit. The nightly agronomy pass runs `cumulativeBetaUptake` at the crop's peak, `applyCropNutrientUptake` draws from soil and posts `nitrogenStressFactor` into the stand's daily quality product. At harvest, `settleCropNutrientsAtHarvest` exports 1.6 lb N/bu for canola (50 lb/bu basis), capped by available soil, and returns unused uptake to organic pools. Canola is *not* in the legume credit chain: `legumePredecessorQualityCredit` returns 1 and no crop-specific N credit is granted; a preceding soybean banks its own 40 lb/ac credit into the soil pool when harvested, which is a soil pool any successor can draw from, not a canola rotation bonus.

## Findings

- CAN-A04 (Medium): `fieldDecisionProjection` nutrient advice reports legume/residue credits for a canola stand (advisory only).
- CAN-A09 (Low): `get_nitrogen_guidance` supports only oats/barley/winter wheat/sorghum; canola's 80 lb/ac reference has no split-N helper.

## Verdict

**Partially functional.** N/P/K uptake, stress, export and the legume-credit exclusion are source-wired; the advisory credit and split-N guidance are incomplete. No runtime probe.
