# Stage 3 — Nutrition: good and bad (`sugar_beet`)

**Result: fully functional.** Gates E R X F O S P pass. Evidence: source-verified (no runtime probe).

## Evidence matrix

| Claim | Source symbol | Evidence class |
|---|---|---|
| 150 lb/ac N reference published and priced | `sugar_beet.json#nitrogen_reference_lb_ac`; `observability.ts#get_crop_guide` `nitrogenReferenceLbAc` (#1806) | committed-artifact + source-verified |
| Product rates → N/P/K applications | `engine/fertilizer.ts#fertilizerNutrientApplication`, `#isFertilizerProductId` | source-verified |
| Beta uptake shape concentrates demand | `engine/nutrient-demand.ts#cumulativeBetaUptake` (#613), `#betaUptakePeak` (#679), `#cropNitrogenFixationFraction` | source-verified |
| Uptake/export really move N/P/K | `engine/crop-nutrients.ts#applyCropNutrientUptake` (#189), `#settleCropNutrientsAtHarvest` (#328); callers `agronomy.ts#1433`, `crop-completion.ts#1572`, `crop-zone-commit.ts#633` | source-verified |
| `nitrogenStressFactor` responds to supply | `engine/crop-nutrients.ts#255-260` calls `engine/yield.ts#nitrogenStressFactor` (#104), feeding the Liebig `min(N,P,K)` channel | source-verified |
| Late/excess N depresses sucrose | `engine/crop-quality.ts#sugarBeetQuality#337` subtracts `max(0, soilNitrogenKgHa − 150) × 0.008` from base sugar | source-verified (unit nuance: `SB26-09`) |
| Fall N on wet ground: denitrification/leaching and mass balance | `engine/soil.ts#dailyDenitrificationLossKgHa`, `#nutrientMassBalance`, `#applyNutrients`, `#updateSoilWithFlux` | source-verified |
| Stale lime drag | `engine/soil-grading.ts#limeStaleStatus`, `#LIME_STALE_DAYS_WITHIN_HORIZON`, `#limeStalenessYieldFactor` | source-verified |
| Slow-release amendment N is capped and dated | `engine/crop-nutrients.ts#amendmentNitrogenCreditPerTick` (`persistenceDays × 4` ticks) | source-verified |
| Stewardship records survive audit | `engine/markets-specialty.ts#stewardshipAudit`, `withLotIdentity` and `field.specialtyIdentity` persist the audit stamp | source-verified (generic seam, not sugar-beet-specific) |

## Complete trace

| Element | Current reality |
|---|---|
| Public tool / action + schema | `order_input` (`tools/registry/inputs.ts#158`) for seed/fertilizer/lime products; `fertilise_field` (`field-work.ts#589`) and `manage_storage`/field-work lime actions; closed registry schemas via `registry.ts#844-905`. |
| Registration / availability | Single registry entries; `availableToolsForState` (#1054) applies phase/domain/cash gates; an unknown product id is rejected at the tool boundary (`fertilizerNutrientApplication`/`isFertilizerProductId`) before any pool is touched. |
| Handler → mutation | Work-order completion (`crop-operations.ts#applyFertilizerWorkOrder`/`#applyLimeWorkOrder`) validates and applies rates; `soil.ts#applyNutrients`/`#applyLime` mutate N/P/K/pH; agronomy draws uptake each tick limited by the beta curve. |
| Scheduler / Night caller | `agronomy.ts#createAgronomySystem` calls `applyCropNutrientUptake` (#1433) per tick and `amendmentNitrogenCreditPerTick`; Night denitrification/mineralization via `soil.ts`; harvest completion calls `settleCropNutrientsAtHarvest` (`crop-completion.ts#1572`, `crop-completion-harvest.ts#830`). |
| Persisted state / invariant | `FieldState.soil` N/P/K pools + organic pools, amendment records (`soil-amendments.ts`), `nutrientMassBalance` reconciliation; `assertStateInvariants` checks finite/non-negative pools. |
| Observation / alert | `get_field_status` publishes nutrient sufficiency/N status and lime-staleness alerts; `observe-alerts.ts#fieldDecisionProjection` shares harvest's latest-test basis; `get_field_budget` reports plan assumptions only. |
| Ledger / NAV | Fertilizer/lime/input purchases post debits; harvest nutrient export is capped at the available soil pool so a higher realised yield cannot overdraw it (`lat.md/crops.md#Yield and harvest`); NAV reads soil and input inventory. |
| Evidence class | source-verified. |

## Assessment

Both good and bad nutrition paths are consequential: split-N inside the uptake curve feeds
the Liebig sufficiency product, lime corrects pH with a within-horizon staleness clock, and
late/excess soil N lowers sucrose in the same helper that grades the lot. Harvest export is
capped by the soil pool. `SB26-09` records the 150 lb/ac vs 150 kg/ha unit drift; it changes
the threshold slightly but does not disable the mechanic. The crop cannot fix its own N
(`nitrogen_reference_lb_ac` 150, `nitrogen_credit_lb_ac` null).
