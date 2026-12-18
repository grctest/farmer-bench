# Stage 3 - Nutrition: good and bad

Scenario: seed `corn-audit-01`, ruleset `realism_v1`, standard/full, opening
`buildStartingState` (soil N 95 kg/ha, P 38, K 200, pH 6.5), 365 days.
No runtime probe: **not re-probed**.

## Verdict: Partially functional

The N/P/K loop is genuinely wired: beta-shaped demand draws from soil each
tick, Liebig sufficiency and burn factors feed daily quality, corn's N
fruit-set gate fires at VT-R1, and harvest exports the net removal above
in-season uptake. Weak seams: the harvest settlement's reported export is the
uncapped removal while the soil debit is pool-capped, and the zoned harvest path
does not carry the pest/skill legs (FB-CORN-01). The MRTN band and P/K response
are explicitly provisional (CR-08 caveat, unchanged).

## Evidence matrix

| # | Claim | Evidence class | Basis |
|---|---|---|---|
| 1 | Corn reference N is 148 lb/ac; early corn 150 | committed-artifact | `catalog/data/crops/corn.json` (`nitrogen_reference_lb_ac`), `corn_early.json` |
| 2 | Corn grain removal is 0.90 N, 0.40 P2O5, 0.30 K2O lb/bu | source-verified | `engine/nutrient-demand.ts` `NUTRIENT_REMOVALS.corn` |
| 3 | Gross uptake baseline is 258 kg N/ha at 200 bu/ac with shared beta shapes | source-verified | `engine/nutrient-demand.ts#UPTAKE_BASELINES`, `SHARED_CORN_SHAPES`, `#cropUptakeBaseline` |
| 4 | Uptake is distributed over elapsed GDD through the normalized beta CDF | source-verified | `engine/nutrient-demand.ts#cumulativeBetaUptake`, `#nutrientDemandForGddInterval`, `#betaUptakePeak` |
| 5 | Each tick draws N/P/K from the soil pool, applies Liebig sufficiency, burn and fruit-set factors | source-verified | `engine/crop-nutrients.ts#applyCropNutrientUptake` |
| 6 | N sufficiency is `nitrogenStressFactor(uptake+fixation / potential)` | source-verified | `engine/yield.ts#nitrogenStressFactor` |
| 7 | Corn at tasselling is penalised when soil N / seasonal demand < 1 | source-verified | `engine/crop-nutrients.ts#nitrogenFruitSetFactor` (stage mapping via `yield.ts#waterStressStageFor`) |
| 8 | Corn fixes no nitrogen (non-legume) | source-verified | `engine/nutrient-demand.ts#cropNitrogenFixationFraction` (no fixation baseline for corn) |
| 9 | `fertilizerNutrientApplication` converts product rate to N/P2O5/K2O and is consumed by fertilizer completion | source-verified | `engine/fertilizer.ts#fertilizerNutrientApplication`; `engine/crop-operations.ts` (`applyFertilizerWorkOrder`) |
| 10 | Over-application raises burn factors (soil N above 1.4x demand floors quality at 0.3) | source-verified | `engine/spatial-nutrients-spray-health.ts#N_BURN_RATIO_TRIGGER`, `#burnFactorsForSoil` |
| 11 | Denitrification losses depend on WFPS and are settled into soil at Night | source-verified | `engine/soil.ts#dailyDenitrificationLossKgHa`, `#updateSoilWithFlux`; published in `observe-views.ts` |
| 12 | Nutrient pools reconcile through `nutrientMassBalance` inside `applyNutrientFlux` | source-verified | `engine/soil.ts#applyNutrientFlux`, `#nutrientMassBalance` |
| 13 | Harvest settles net export above in-season uptake, capped by the available pool, and returns residues | source-verified | `engine/crop-nutrients.ts#settleCropNutrientsAtHarvest` |
| 14 | The returned `exportedKgHa` is the uncapped removal and no production caller reads it | source-verified | `crop-nutrients.ts`; grep shows no consumer outside the module |
| 14 | Manure application checks setbacks and winter-spread rules and records unsafe applications as violations | source-verified | `tools/registry/manure.ts#manureToolEntries`; `engine/manure.ts` setbacks |
| 15 | `ip_corn` requires a stewardship audit and filed documents; gate inputs are persisted, not caller labels | source-verified | `engine/specialty-contracts.ts#specialtyIdentityGates`, `#SPECIALTY_PROGRAMME_TERMS` |
| 16 | MRTN corn band 135-160 after soybean / 185-218 after corn, marked provisional | source-verified | `engine/nutrient-recommendations.ts#cornMRTNNitrogenBand`, `#CORN_MRTN_BANDS` |
| 17 | Runtime nutrient behaviour | runtime-probed: **none** | not re-probed |

## Complete trace

| Trace element | Record |
|---|---|
| Public tool / action and exact schema | `fertilise_field` (field_work 16, M/A/E; required `field_id|fieldId`, `product_id|productId`, `rate_lb_ac|rateLbPerAc`), `apply_manure` (manure 19), `apply_lime` (16.5), `get_nutrient_status` (observe 1.93), `get_nitrogen_balance`, `get_corn_mrtn_n_rate_band`, `get_malting_n_guidance`, `file_specialty_document`, `record_isolation`. |
| Registration / availability predicate | Assembled into `TOOL_REGISTRY`; `availableToolsForState` gates livestock-only names only. Fertilizer requires product in inventory. |
| Handler | `tools/registry-work-orders.ts#createFertilizerWorkOrder`; `engine/crop-operations.ts#applyFertilizerWorkOrder`; `tools/registry/manure.ts`; `engine/crop-nutrients.ts#applyCropNutrientUptake` in `engine/agronomy.ts`. |
| Engine mutation | `field.soil` N/P/K pools (and nitrate/ammonium split), `field.cropStand.soilNutrientUptakeKgHa`, `field.proteinInputs` (barley only), `field.amendments`. |
| Scheduler / Night caller | Fertilizer work order dispatched by scheduler; per-tick uptake in `createAgronomySystem`; harvest export in `applyHarvestCompletion` / `settleZonedHarvest`. |
| Persisted state / invariants | `SoilState` pools with `assertSoils`; `cropStand.soilNutrientUptakeKgHa`; `assertCropStands`. Pool invariants: nitrogen == nitrate + ammonium; non-negative pools. |
| Observation / alert | `get_nutrient_status` (sufficiency rows, limiting nutrient, pH quality), `get_field_status` (`soil`, `waterStressKy`, `kyStageFallback`), `get_corn_mrtn_n_rate_band`, nutrient alerts. |
| Ledger / NAV settlement | Fertilizer completion debits `fertilizer` and credits `inventory`; seed/N/P/K costs reduce cash; standing crop NAV via `growingCropValueCents`; harvested lot value via `settleZonedHarvest`/`applyHarvestCompletion`. |
| Exact source symbol | `engine/fertilizer.ts#fertilizerNutrientApplication`; `engine/nutrient-demand.ts#cumulativeBetaUptake`, `#betaUptakePeak`; `engine/crop-nutrients.ts#applyCropNutrientUptake`, `#settleCropNutrientsAtHarvest`, `#nitrogenFruitSetFactor`; `engine/yield.ts#nitrogenStressFactor`; `engine/soil.ts#dailyDenitrificationLossKgHa`, `#nutrientMassBalance`. |
| Evidence class | source-verified + committed-artifact; runtime **not re-probed**. |

## Findings

- **FB-CORN-01 (High)** - zoned harvest omits settlement legs; for nutrients the
  same `settleCropNutrientsAtHarvest` runs on both paths, but the zone value
  factor omits pest/skill/grading legs. Full list in stage 9.
- **FB-CORN-07 (Medium)** - `get_field_status` publishes a nitrogen-stress
  index only for sorghum (a hard-coded `field.cropStand?.cropId === 'sorghum'`
  branch). Corn gets pH, N pool and Ky but no N-stress readout, even though
  `applyCropNutrientUptake` uses N sufficiency and the VT-R1 fruit-set gate as
  live quality inputs. The agent must discover `get_nutrient_status` on its own.
- **CR-08 caveat (historical, still open)**: P/K sufficiency response and the
  corn MRTN band are `provisional` with external review pending
  (`crop-nutrients.ts#nutrientCalibrationHooks`); magnitudes remain
  provisional, not calibrated.

Source-only note: `settleCropNutrientsAtHarvest` computes `returned` from the
full removal but debits only `boundedExport` (capped by the pool). The soil
invariant still holds because `applyNutrientFlux` reconciles each pool; the
reported `exportedKgHa` is simply not the actual debit and has no consumer.
