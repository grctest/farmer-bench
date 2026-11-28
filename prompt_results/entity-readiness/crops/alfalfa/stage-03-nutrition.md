# Stage 3 — Nutrition: good and bad

## Claim under audit

Verify P/K uptake, harvest debit and no automatic N credit.

## End-to-end trace (direct source read; runtime not re-probed)

| Trace field | Current-source finding |
| --- | --- |
| Public tool / action + schema | `apply_fertilizer` / `get_field_status` |
| Registration + availability predicate | field-work registry |
| Handler | crop-nutrients.ts#applyCropNutrientUptake:187 / #settleCropNutrientsAtHarvest:336 |
| Engine mutation | Stand and soil N/P/K mutate |
| Scheduler / Night caller | Fertilizer work order binds spreader |
| Persisted state + invariants | Field soil pool; nutrient demand rows |
| Observation / alert | get_field_status publishes stress |
| Ledger / NAV settlement | Fertilizer cost posts |
| Exact source symbols | crop-nutrients.ts:187,336; nutrient-demand.ts#cumulativeBetaUptake:617; alfalfa.json:44,84 |
| Evidence class | source-verified |

## Evidence matrix

| # | Claim checked against current source | Exact symbol / location | Evidence class | Result |
| --- | --- | --- | --- | --- |
| 1 | Null N fields preserved at load | alfalfa.json:44,84 | source-verified | PASS |
| 2 | P/K uptake and harvest debit live | crop-nutrients.ts:187,336; crop-completion.ts:1349 | source-verified | PASS |
| 3 | No automatic N credit minted for alfalfa | nitrogen_credit_lb_ac null | source-verified | PASS |

## Gate assessment

| Gate | Assessment | Note |
| --- | --- | --- |
| Exposed | PASS | pass |
| Reachable | PASS | pass |
| Executed | PASS | pass |
| Effective | PASS | pass |
| Observable and recoverable | PASS | pass |
| Settled and durable | PASS | pass |
| Repeatable and economical | NOT VERIFIED | No runtime probe or complete source trace in this pass |

## Findings pinned to this stage

No finding ID is pinned to this stage's evidence matrix. Entity-level findings are listed in `findings-and-fixes.md`.

## Stage verdict

Stage 3 verdict: nutrition is coherent with the no-N entity contract.
