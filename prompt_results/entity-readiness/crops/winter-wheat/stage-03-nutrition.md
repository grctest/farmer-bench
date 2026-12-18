# Stage 3 — Nutrition: good and bad

**Verdict: Fully functional.** Evidence class: `source-verified`.

## Evidence matrix

| Claim | Exact source symbol | Class |
|---|---|---|
| 90 lb/ac N reference is crop-specific, not a generic small-grain default | `winter_wheat.json#nitrogen_reference_lb_ac:103` | source-verified |
| Rate conversion N/P/K, product validation | `engine/fertilizer.ts#fertilizerNutrientApplication`, `#isFertilizerProductId` | source-verified |
| Beta uptake curve and peak | `engine/nutrient-demand.ts#cropUptakeShapes:53/176/314`, `#cumulativeBetaUptake`, `#betaUptakePeak` | source-verified |
| Uptake / harvest export move soil pools; 80 bu/ac export debits pool | `engine/crop-nutrients.ts#applyCropNutrientUptake`, `#settleCropNutrientsAtHarvest`; export capped at available soil pool (`lat.md/crops.md#Nutrients and fertilizer`) | source-verified |
| Low sufficiency reduces N factor | `engine/crop-nutrients.ts:255-260` uses `yield.ts#nitrogenStressFactor` (single writer) | source-verified |
| Split spring application scored; top-dress cutoff includes wheat | `engine/nutrient-timing.ts#splitNitrogenEfficacy` (0.67 / 0.75 / 1.0), `#isTopDressPastCutoff:273` (`winter_wheat: ['flowering','grain_fill','mature']`) | source-verified |
| Fall N on wet ground: denitrification/leaching and mass balance | `engine/soil.ts#dailyDenitrificationLossKgHa`, `#nutrientMassBalance`, `#applyNutrients`; `engine/nutrient-timing.ts#fallAnhydrousAllowed`, `#wetSpringRetention`, `#ureaIncorporationEfficacy` | source-verified |
| Lime corrects pH; stale lime with horizon-aware clock | `engine/soil.ts#applyLime`; `engine/soil-grading.ts#limeStaleStatus`, `#LIME_STALE_DAYS_WITHIN_HORIZON`, `#limeStalenessYieldFactor` (`lat.md/crops.md:19`) | source-verified |

## Complete trace

- **Public tool / action + schema:** `fertilise_field` (field_work, order 15–16.5), `variable_rate_apply` (order 16.6), `apply_lime` / `createLimeWorkOrder`, `apply_manure` (order 19), `get_soil_report`, `get_field_status`.
- **Registration / availability:** `tools/registry/field-work.ts#fieldWorkToolEntries`, `tools/registry/observability-variable-rate.ts#variableRateApply`, `tools/registry-work-order-lime.ts#createLimeWorkOrder`, `tools/registry/manure.ts#manureToolEntries`.
- **Handler:** `engine/crop-operations.ts#applyFertilizerWorkOrder`, `#applyLimeWorkOrder`; `engine/fertilizer.ts#fertilizerNutrientApplication` rejects unknown product ids at the tool boundary (`lat.md/crops.md#Nutrients and fertilizer`); `engine/nutrient-timing.ts#isTopDressPastCutoff` and split-N staging checked by `tools/registry-work-orders.ts#createFertilizerWorkOrder`.
- **Engine mutation:** `engine/soil.ts#applyNutrients/#applyNutrientFlux/#applyLime` move N/P/K/pH; `engine/crop-nutrients.ts#applyCropNutrientUptake` draws per tick; `#settleCropNutrientsAtHarvest` exports net removal (capped at pool) and returns residue.
- **Scheduler / Night caller:** `engine/agronomy.ts#createAgronomySystem` calls `applyCropNutrientUptake` per tick; settlement at harvest completion (`engine/crop-completion-harvest.ts#applyHarvestCompletion`); Night mineralization/denitrification via `engine/soil.ts#dailyNitrogenMineralizationKgHa/#dailyDenitrificationLossKgHa`.
- **Persisted state / invariants:** soil N/P/K pools, pH, amendment records with dated windows; `engine/state/invariants.ts` checks finite/bounded pools; nutrient mass-balance reconciliation.
- **Observation / alert:** `get_field_status` publishes nutrient sufficiency/stress; `lat.md/nutrient-herd-detail.md#Timing and retention` documents `isTopDressPastCutoff` and `spreaderUniformityOutcome`; staged N advice via `engine/observe-alerts.ts#fieldDecisionProjection`.
- **Ledger / NAV settlement:** fertilizer/lime/manure purchases post `crop_protection`/`fertilizer` debit and cash credit through `postLedgerEntry`; harvest export is a physical pool debit (not a cash event).
- **Exact symbols:** as in matrix; all `source-verified`.

## Findings

None. The 90 lb/ac value is winter-wheat-specific and is not silently replaced by a generic default; `nutrient-timing.ts` explicitly treats `winter_wheat` in the top-dress cutoff.

## Resolved since prior audit

- "Uptake/settlement not moving N/P/K" concern resolved (`crop-nutrients.ts#applyCropNutrientUptake/#settleCropNutrientsAtHarvest` live).
