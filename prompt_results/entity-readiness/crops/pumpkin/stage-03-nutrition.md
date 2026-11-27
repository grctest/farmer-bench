# Stage 3 — Nutrition: good and bad (pumpkin)

Verdict: **Fully functional** for the core N/P/K and fruit-set coupling mechanics; advisory/manure-stewardship seams are partial. Finding IDs: none critical; related PF-01 (holding) and PF-03 (programme documents).

## Evidence matrix

| Claim | Evidence | Source symbol / file:line | Class |
|---|---|---|---|
| Reference N 100 lb/ac, no automatic credit | Pass | `data/crops/pumpkin.json:63` (`nitrogen_credit_lb_ac: null`), `:103` (`nitrogen_reference_lb_ac: 100`) | source-verified |
| `fertilizerNutrientApplication` converts rates to N/P/K | Pass | `engine/fertilizer.ts#fertilizerNutrientApplication`; `isFertilizerProductId` validates | source-verified |
| `applyCropNutrientUptake` moves N/P/K and sufficiency | Pass | `engine/crop-nutrients.ts#applyCropNutrientUptake` 165-287; called `agronomy.ts:752-763` | source-verified |
| `cumulativeBetaUptake` / `betaUptakePeak` shape demand | Pass | `engine/nutrient-demand.ts#cumulativeBetaUptake`, `#betaUptakePeak`; `cropUptakeShapes` keyed by pumpkin (`nutrient-demand.ts:86,198,298`) | source-verified |
| `settleCropNutrientsAtHarvest` reconciles export vs soil pool | Pass | `crop-nutrients.ts#settleCropNutrientsAtHarvest` 290+; called `crop-completion.ts:873` | source-verified |
| `nitrogenStressFactor` falls at low sufficiency | Pass | `engine/yield.ts#nitrogenStressFactor` 97-177; sufficiency from `soil.ts#nutrientSufficiency` | source-verified |
| `nitrogenFruitSetFactor` couples N excess to fruit set | Pass | `crop-nutrients.ts#nitrogenFruitSetFactor` 79-98 (`pumpkin`/`dry_bean` only); called inside `applyCropNutrientUptake` at `:279` | source-verified |
| Over-application penalises fruit | Pass | Above formula returns as low as 0.5 when soil N/demand >1.25 | source-verified |
| Fall N on wet ground: denitrification/leaching, mass balance | Pass | `soil.ts#dailyDenitrificationLossKgHa`, `#nutrientMassBalance`, `#SOIL_NITROGEN_BASELINES`, `#dailyNitrogenMineralizationKgHa`; `nutrient-timing.ts#fallAnhydrousAllowed`, `#wetSpringRetention`, `#nitrateCreditDecay` | source-verified |
| Lime corrects pH; stale lime penalised | Pass | `soil.ts#applyLime`; `crop-completion.ts:926-945` `limeStaleStatus` feeds `soilGradingQualityFactor` | source-verified |
| Manure setbacks / specialty stewardship records survive audit | Partial | `engine/manure-application.ts` setback rules; `specialty-contracts.ts#recordChainAudit`/audit helpers exist; no pumpkin-specific programme documents (PF-03) | source-verified |

## Full trace

- **Public tool/action + exact schema.** `fertilise_field` (required args `field_id|fieldId`, `product_id|productId`, `rate_lb_ac|rateLbPerAc` in `tools/registry.ts#REQUIRED_TOOL_ARGS:272-276`); `apply_lime`/`soil_amendment` (`tools/registry/soil-amendments.ts`), `manage_manure`, `schedule_fertigation`.
- **Registration/availability predicate.** `fieldWorkToolEntries` spread at `tools/registry.ts:134`; phase gating per tool; `REQUIRED_TOOL_ARGS` enforced in dispatch schema (`tools/registry.ts#withRequiredArgs:352-375`), validated at `runner/dispatcher.ts:1169`.
- **Handler.** `tools/registry/field-work.ts#fertiliseField` builds `fertilize_soil` effectData; activation binds machine/operator or queues (`tools/registry-work-orders.ts#maybeActivateCropWorkOrder`).
- **Engine mutation.** `engine/crop-operations.ts#applyFieldOperationCompletion` → `soil.ts#applyNutrients`; daily `applyCropNutrientUptake` in `agronomy.ts:752-763` moves N/P/K into `stand.soilUptakeKgHa` and soil; harvest `settleCropNutrientsAtHarvest` in `crop-completion.ts:873` caps export by soil pool.
- **Scheduler/Night caller.** `createAgronomySystem` tick pass (per-tick uptake); scheduler completes queued fertilize work orders (`engine/scheduler/index.ts#runScheduler`).
- **Persisted state + invariants.** `FieldState.soil` N/P/K/pH/lime; `stand.soilNutrientUptakeKgHa`; `assertStateInvariants` reserves fertilizer in `invariants.ts:540-565` (work-order reservations cannot exceed inventory).
- **Observation/alert.** `get_field_status` publishes soil N/P/K/pH/limeStatus (`observability.ts:256-272`); `establishmentBlockFor` (`w3-read-tools.ts:77-97`) publishes seed population band.
- **Ledger/NAV settlement.** Fertilizer cash posts via work-order/`input-market` paths; nutrient quality affects lot `valueCentsPerUnit` at harvest (`crop-completion.ts:1138-1184`).
- **Source symbols.** `engine/crop-nutrients.ts#nitrogenFruitSetFactor:79`, `#applyCropNutrientUptake:165`, `#settleCropNutrientsAtHarvest:290`; `engine/nutrient-demand.ts#cumulativeBetaUptake`; `engine/yield.ts#nitrogenStressFactor:97`; `engine/fertilizer.ts#fertilizerNutrientApplication`; `engine/soil.ts#phQualityFactor:687`.
- **Evidence class.** source-verified.
