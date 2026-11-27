# Stage 3 — Nutrition: good and bad

N/P/K uptake and harvest export are live for dry beans at its distinct beta curve, but the catalog's 40 lb/ac N reference is not the demand the engine uses, and over-application does not delay maturity or raise harvest moisture.

## Evidence matrix

| Claim | Evidence class | Status | Source |
|---|---|---|---|
| `fertilizerNutrientApplication` converts rates to N/P/K | source-verified | PASS | `engine/fertilizer.ts#fertilizerNutrientApplication`; `engine/crop-completion.ts` fertilize completion |
| `applyCropNutrientUptake` + `settleCropNutrientsAtHarvest` move N/P/K and export at harvest | source-verified | PASS | `crop-nutrients.ts:165-289,290+`; `agronomy.ts:754`; `crop-completion.ts:873-879` |
| Distinct dry-bean beta uptake shape and baseline (126/34/98 kg/ha) | source-verified | PASS | `nutrient-demand.ts:76-80,192-196,292-296,331,475,541` |
| 40 lb/ac catalog N reference drives cost estimate | source-verified | PASS | `dry_bean.json:103`; `catalog/economics.ts#nitrogenCostCentsPerAcre:123-137` |
| 40 lb/ac is the demand used by uptake / N stress responds at 40 lb/ac | source-verified | **FAIL (DB-06)** | `nutrient-demand.ts:192-196` has no fixation fraction; `soil.ts#nitrogenStress` has no live caller |
| Over-application delays maturity / raises harvest moisture | source-verified | **FAIL (DB-06)** | salt burn only: `crop-nutrients.ts:246-288`; moisture from weather/profile: `crop-completion.ts:831-837` |
| Fall N denitrification/leaching, lime pH, setbacks | source-verified | PASS | `soil.ts#dailyDenitrificationLossKgHa#nutrientMassBalance#applyLime#phQualityFactor`; `nutrient-timing.ts#fallAnhydrousAllowed` |
| Manure plan / label-PHI-REI obligations | source-verified | PASS | `engine/manure-application.ts`; `tools/work-order-label-checks.ts#applySprayLabelChecks#BLOCKING_LABEL_REASONS` |

## Full trace

- **Public tool/action + exact schema.** `fertilise_field` (field_work) requires `field_id`, `product_id`, `rate_lb_ac` alternatives (`registry.ts:277-289`); `apply_lime` and `manage_storage`/`plant_field` accept their catalog ids. `get_field_status` publishes `soil.nitrogenKgHa/phosphorusKgHa/potassiumKgHa/ph` and `limeStatus` (`observability.ts:245-274`).
- **Registration/availability predicate.** Single registrations, phase `*` for reads and M/A/E for many mutations, no livestock prerequisite (`registry.ts:380-517`).
- **Handler.** Fertilize work-order completion converts product rate via `fertilizerNutrientApplication`, validates `isFertilizerProductId`, and calls `applyNutrients`/`applyLime` on soil. `applyCropNutrientUptake` draws stage-shaped demand each tick (`agronomy.ts:754`); `settleCropNutrientsAtHarvest` removes net export capped by the soil pool (`crop-completion.ts:873-879`).
- **Engine mutation.** `soil.nitrogenKgHa/nitrateNitrogenKgHa/phosphorusKgHa/potassiumKgHa`, `field.cropStand.soilNutrientUptakeKgHa`, `cumulativeQuality`, `field.lime`. Uptake multiplies sufficiency, burn factors and `nitrogenFruitSetFactor` into daily quality (`crop-nutrients.ts:270-288`).
- **Scheduler/Night caller.** `createSchedulerSystem` settles fertilize orders (`scheduler/index.ts`); `createAgronomySystem` calls uptake each field pass (`agronomy.ts:754`); Night soil flux moves N (`soil.ts#updateSoilWithFlux`, `dailyDenitrificationLossKgHa`).
- **Persisted state + invariants.** Soil pools and `cropStand.soilNutrientUptakeKgHa` survive ticks; `assertStateInvariants` verifies non-negative finite quantities and application accounting (`invariants.ts:89,270-272,975`).
- **Observation/alert.** `get_field_status` soil block and `get_profit_levers`/`record_crop_plan` budgets; `nutrientCalibrationHooks()` exposes uptake hooks (`crop-nutrients.ts:131-164`). No dry-bean-specific "apply 40 lb N" guidance in `get_crop_guide`.
- **Ledger/NAV settlement.** Fertilizer/lime purchases post to input accounts; `cropPlanBudget` prices caller assumptions only; growing-crop NAV uses `growingCropValueCents` (`scoring.ts:962`).
- **Exact source symbols.** `engine/fertilizer.ts#fertilizerNutrientApplication#isFertilizerProductId`, `engine/crop-nutrients.ts#applyCropNutrientUptake#settleCropNutrientsAtHarvest#nitrogenFruitSetFactor`, `engine/nutrient-demand.ts#cropUptakeShapes#cumulativeBetaUptake#betaUptakePeak#cropNitrogenFixationFraction`, `engine/soil.ts#applyNutrients#applyLime#dailyDenitrificationLossKgHa#nutrientMassBalance`, `catalog/economics.ts#nitrogenCostCentsPerAcre`.
- **Evidence class.** Engine wiring: source-verified. Catalog values: committed-artifact. No runtime probe.

## Gate notes

Exposed/Reachable/Executed PASS; Effective **PARTIAL** (40 lb/ac target vs 126 kg/ha demand — DB-06); Observable **PARTIAL**; Settled PASS; Repeatable PASS.

## Stage verdict

**Partially functional.** Nutrient settlement is real; the dry-bean-specific 40 lb/ac target and over-application maturity/moisture effects are not wired to the demand/moisture path.
