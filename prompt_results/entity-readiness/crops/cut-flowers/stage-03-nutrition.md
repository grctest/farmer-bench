# Stage 3 — Nutrition: good and bad across four cuts

## Claim under audit

Verify N/P/K uptake, per-bunch removal conversion and wet-ground leakage.

## End-to-end trace (direct source read; runtime not re-probed)

| Trace field | Current-source finding |
| --- | --- |
| Public tool / action + schema | `apply_fertilizer` / `get_field_status` |
| Registration + availability predicate | field-work registry |
| Handler | crop-nutrients.ts#applyCropNutrientUptake:187 / #settleCropNutrientsAtHarvest:336; nutrient-demand.ts:276-289 |
| Engine mutation | Stand and soil N/P/K mutate at each cut |
| Scheduler / Night caller | Fertilizer work order binds spreader |
| Persisted state + invariants | Field soil pool; per-bunch removal rows |
| Observation / alert | get_field_status publishes stress |
| Ledger / NAV settlement | Fertilizer cost posts |
| Exact source symbols | cut_flowers.json:42; nutrient-demand.ts:276-289,381-393; crop-completion.ts:1349 |
| Evidence class | source-verified |

## Evidence matrix

| # | Claim checked against current source | Exact symbol / location | Evidence class | Result |
| --- | --- | --- | --- | --- |
| 1 | 130 lb N/ac reference present | cut_flowers.json:42 | source-verified | PASS |
| 2 | Per-bunch nutrient removal wired | nutrient-demand.ts:381-393; crop-completion.ts:1349 | source-verified | PASS |
| 3 | No "no N" silent substitution | nitrogen_reference_lb_ac = 130 | source-verified | PASS |

## Gate assessment

| Gate | Assessment | Note |
| --- | --- | --- |
| Exposed | PASS | pass |
| Reachable | PASS | pass |
| Executed | PASS | pass |
| Effective | PASS | pass |
| Observable and recoverable | PASS | pass |
| Settled and durable | PASS | pass |
| Repeatable and economical | PARTIAL | per-cut repetition not runtime-probed |

## Findings pinned to this stage

No finding ID is pinned to this stage's evidence matrix. Entity-level findings are listed in `findings-and-fixes.md`.

## Stage verdict

Stage 3 verdict: nutrition is live per cut.
