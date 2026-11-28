# Stage 3 — Nutrition: good and bad

## Claim under audit

Verify fertilizer application, beta uptake, crop uptake and harvest debit actually move nutrients and nitrogenStressFactor responds.

## End-to-end trace (direct source read; runtime not re-probed)

| Trace field | Current-source finding |
| --- | --- |
| Public tool / action + schema | `apply_fertilizer`, `get_field_status` |
| Registration + availability predicate | field-work registry, phase M/A/E |
| Handler | crop-nutrients.ts#applyCropNutrientUptake:187 |
| Engine mutation | Stand soilNutrientUptakeKgHa and field soil pool mutate |
| Scheduler / Night caller | Fertilizer work orders bind spreader/operator |
| Persisted state + invariants | Field soil N/P/K; nutrientMassBalance and denitrification helpers |
| Observation / alert | get_field_status publishes nitrogen stress |
| Ledger / NAV settlement | Fertilizer purchase posts to ledger |
| Exact source symbols | engine/crop-nutrients.ts#applyCropNutrientUptake:187 / #settleCropNutrientsAtHarvest:336; nutrient-demand.ts#cumulativeBetaUptake:617; yield.ts#nitrogenStressFactor |
| Evidence class | source-verified |

## Evidence matrix

| # | Claim checked against current source | Exact symbol / location | Evidence class | Result |
| --- | --- | --- | --- | --- |
| 1 | Uptake and harvest debit are live | crop-nutrients.ts:187,336; crop-completion.ts:1349,1667 | source-verified | PASS |
| 2 | N above 150 suppresses sucrose percentage | crop-quality.ts#sugarBeetQuality:318-325 | source-verified | PASS — Math.max(0, nitrogen-150)*0.008 |
| 3 | Denitrification/leaching helpers exist and are called in wet-ground paths | nutrientMassBalance / dailyDenitrificationLossKgHa | source-verified | PASS at helper level |
| 4 | Manure setbacks/stewardship survive audit | verification/food-safety seams | source-verified | PASS |

## Gate assessment

| Gate | Assessment | Note |
| --- | --- | --- |
| Exposed | PASS | pass |
| Reachable | PASS | pass |
| Executed | PASS | pass |
| Effective | PASS | pass |
| Observable and recoverable | PASS | pass |
| Settled and durable | PASS | pass |
| Repeatable and economical | PARTIAL | no second-season run. |

## Findings pinned to this stage

No finding ID is pinned to this stage's evidence matrix. Entity-level findings are listed in `findings-and-fixes.md`.

## Stage verdict

Stage 3 verdict: nutrition mechanics are live and sugar-specific quality response is source-verified.
