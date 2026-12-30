# Stage 3 — Nutrition: good and bad fertility

## Scope

Verify that a 40 lb/ac N reference is live, that N/P/K uptake and harvest export settle,
that nitrogen stress responds, and that over-application, stale lime, denitrification,
manure setbacks and spray label gates are enforced.

## Evidence matrix

| Claim | Evidence | Source anchor |
|---|---|---|
| `dry_bean` nitrogen reference is 40 lb/ac | source-verified | `src/farmbench/catalog/data/crops/dry_bean.json#nitrogen_reference_lb_ac`; published via `observability.ts` |
| Fertilizer application maths | source-verified | `src/farmbench/engine/fertilizer.ts#fertilizerNutrientApplication`; `src/farmbench/engine/crop-operations.ts` |
| In-season uptake draws N/P/K | source-verified | `src/farmbench/engine/crop-nutrients.ts#applyCropNutrientUptake`; called from `agronomy.ts:1465` |
| Uptake shape (beta curve) for dry bean | source-verified | `src/farmbench/engine/nutrient-demand.ts` (dry_bean entries), `#cumulativeBetaUptake`, `#betaUptakePeak` |
| Harvest export reconciles and is pool-capped | source-verified | `crop-nutrients.ts#settleCropNutrientsAtHarvest`; called from `crop-completion-harvest.ts:908`, `crop-completion.ts:1577` |
| Nitrogen stress responds at the low target | source-verified | `src/farmbench/engine/yield.ts#nitrogenStressFactor`; used at `crop-nutrients.ts:260` |
| Excess N penalises fruit set | source-verified | `crop-nutrients.ts` (`cropId === 'pumpkin' || cropId === 'dry_bean'` above 1.25 ratio) |
| Denitrification / mass balance | source-verified | `src/farmbench/engine/soil.ts#dailyDenitrificationLossKgHa`, `#nutrientMassBalance` |
| Lime staleness is within-horizon | source-verified | `src/farmbench/engine/soil-grading.ts#limeStaleStatus`, `#LIME_STALE_DAYS_WITHIN_HORIZON`, `#limeStalenessYieldFactor` |
| Manure setback / winter rules | source-verified | `src/farmbench/tools/registry/manure.ts#manureToolEntries` (`apply_manure`) |
| Label/PHI/REI gates on a failed sclerotinia spray | source-verified | `src/farmbench/tools/work-order-label-checks.ts#applySprayLabelChecks`, `#BLOCKING_LABEL_REASONS` |
| Dry-bean sclerotinia spray window | source-verified | `src/farmbench/engine/pests.ts#CROP_SPRAY_WINDOWS` (`dry_bean`), `#cropSprayWindowAlert`; `PEST_PROFILES['dry_bean_sclerotinia']` |

## Trace

- **Exposed / Reachable** — `fertilise_field`, `schedule_fertigation`, `apply_manure`,
  `spray_field` all registered; `get_field_status` publishes the 40 lb/ac reference.
- **Executed** — agronomy calls `applyCropNutrientUptake`; harvest calls
  `settleCropNutrientsAtHarvest`.
- **Effective** — uptake is Liebig-limited and burn-penalised; over-N delays via the
  fruit-set penalty; denitrification and mass balance move the pool; lime staleness
  ceiling drags quality until retested.
- **Observable** — nutrient sufficiency and N stress are surfaced through field status.
- **Settled and durable** — nutrient pool changes persist on `field.soil`; balances are
  checked by `nutrientMassBalance`.

## Verdict

**Fully functional** (source-verified). No runtime probe.
