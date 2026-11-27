# Stage 3 — Nutrition: good and bad

**Verdict: Partially functional.** N→protein is live and consequential, N/P/K uptake and harvest export settle, denitrification/leaching are modeled. Split-N application overwrites the protein input (B-01) and `nitrogenStressFactor` is unwired (B-09). No runtime probe.

## Evidence matrix

| Claim | Evidence | Class | Gate |
|---|---|---|---|
| Reference N 80 lb/ac | `barley.json:103`; `SPECIALTY_PROGRAMME_TERMS` guidance tool `observability.ts:883-968` | source-verified | Exposed/Effective |
| `barleyProteinPctFromNitrogen` | `crop-nutrients.ts:105-123`; callers `crop-operations.ts:272`, `crop-completion.ts:971`, `observability.ts:912` | source-verified | Executed/Effective |
| Fertilizer → N/P/K | `fertilizer.ts#fertilizerNutrientApplication`; `soil.ts#applyNutrients` | source-verified | Executed |
| `cumulativeBetaUptake`/`betaUptakePeak` | `nutrient-demand.ts:475,541`; uptake fraction at `:536,596` | source-verified | Executed |
| `applyCropNutrientUptake` | `crop-nutrients.ts:165`; live call `agronomy.ts:754` | source-verified | Executed/Effective |
| `settleCropNutrientsAtHarvest` | `crop-nutrients.ts:290`; live call `crop-completion.ts:873` | source-verified | Executed |
| Denitrification/leaching | `soil.ts#dailyDenitrificationLossKgHa:841` (live at `:571`), `#nutrientMassBalance:899-1006` | source-verified | Executed |
| `nitrogenStressFactor` responds | `yield.ts:97-104` has **no engine caller**; soil sufficiency (`crop-nutrients.ts:234`) carries N effect | source-verified | Gap (B-09) |
| Split N vs single heavy dose | `crop-operations.ts:263-293` overwrites `proteinInputs` each pass | source-verified | Gap (B-01) |

## Full trace

- **Public tool/action + exact schema.** `fertilise_field` / work-order `fertilize` with `productId`, `rateLbPerAcre`, `fieldId` (`tools/registry-work-orders.ts`, `tools/registry/field-work.ts`); `order_input` buys seed/fertilizer (`tools/registry/inputs.ts`); `get_malting_n_guidance` (`observability.ts:883-890`, read-only, accepts `nitrogenTiming`, `fieldId|field_id`, `soilNSupplyLbAc`, `seedLotId|lotId|seedLotKey`) publishes the response surface and in-band N rates (`:911-925`). This is the agent's N lever and its forecast.
- **Registration/availability predicate.** `fertilise_field` is a `field_work` work-order tool, capacity/seed reservation bound at activation (`registry-work-order-activation.ts:837-852`); `get_malting_n_guidance` is `phase: '*'`, `readOnly: true`, no prerequisite; no duplicate registration (`registry.ts:432-441`).
- **Handler.** `applyFertilizeWorkOrder` in `crop-operations.ts:230-301`: consumes inventory, posts `fertilizer`/`inventory` ledger lines (`:240-259`), acidifies soil under synthetic N (`:231-239`), and writes `field.proteinInputs` (`:263-293`). Idempotency and arg normalization at `dispatcher.ts:1169,1385-1389`.
- **Engine mutation.** `applyNutrients` moves N/P/K pools; `applyCropNutrientUptake` (`agronomy.ts:754`) draws them on thermal time via `cumulativeBetaUptake`; `settleCropNutrientsAtHarvest` (`crop-completion.ts:873`) exports N/P/K capped by the soil pool.
- **Scheduler/Night caller.** `createSchedulerSystem` binds operator/machine and gates crop completion (`scheduler/index.ts`); agronomy tick applies daily uptake (`agronomy.ts:754`); `runTick` checks invariants (`tick.ts:103`).
- **Persisted state + invariants.** `FieldState.soil`, `FieldState.proteinInputs` (`field-state.ts:157`), `cropStand` quality ledger; `invariants-foundation.ts:109-117` bounds protein inputs; `assertStateInvariants` checks crop-stand sensitivities sum to one and quality ledger.
- **Observation/alert.** `get_field_status` soil N/P/K/pH and `get_nutrient_status`, `get_malting_n_guidance`, `pendingInputs` for undelivered fertilizer; **no projected grain protein on `get_field_status`** (B-05).
- **Ledger/NAV settlement.** Fertilizer inventory cost posts to `fertilizer`/`inventory` at application; soil N/P/K/compaction enter `environmentalQualityBreakdown` NAV (`scoring.ts`); protein-derived grade enters lot value at harvest (`crop-completion.ts:1138-1184`).
- **Exact source symbols.** `crop-nutrients.ts#barleyProteinPctFromNitrogen:105`, `#applyCropNutrientUptake:165`, `#settleCropNutrientsAtHarvest:290`; `nutrient-demand.ts#cumulativeBetaUptake:475`, `#betaUptakePeak:541`; `fertilizer.ts#fertilizerNutrientApplication`; `soil.ts#dailyDenitrificationLossKgHa:841`, `#nutrientMassBalance:899`; `yield.ts#nitrogenStressFactor:97`; `crop-operations.ts:263-293`.
- **Evidence class.** `source-verified`. `committed-artifact`: none specific. `runtime-probed`: none.

## Gaps carried forward

B-01 (split-N overwrites protein), B-05 (missing field protein projection), B-09 (`nitrogenStressFactor` unwired). Fix and scenarios in [findings-and-fixes.md](findings-and-fixes.md).
