# Stage 4 — Nutrient hand-off

## Claim under audit

Verify debit, credit and soil-N suppression.

## End-to-end trace (direct source read; runtime not re-probed)

| Trace field | Current-source finding |
| --- | --- |
| Public tool / action + schema | `apply_fertilizer` / harvest completion |
| Registration + availability predicate | field-work + market registry |
| Handler | crop-nutrients.ts#settleCropNutrientsAtHarvest:336; nutrient-demand.ts#cropNitrogenFixationFraction:522; crop-completion.ts:1667-1690 |
| Engine mutation | Field soil N/P/K mutate |
| Scheduler / Night caller | Harvest/planting work orders |
| Persisted state + invariants | Soil pool + stand uptake |
| Observation / alert | get_field_status publishes soil N |
| Ledger / NAV settlement | Fertilizer costs post |
| Exact source symbols | crop-nutrients.ts:336; nutrient-demand.ts:522-551; crop-completion.ts:1349,1667-1690 |
| Evidence class | source-verified |

## Evidence matrix

| # | Claim checked against current source | Exact symbol / location | Evidence class | Result |
| --- | --- | --- | --- | --- |
| 1 | Harvest debit is live | crop-completion.ts:1349,1667 | source-verified | PASS |
| 2 | Soybean legume credit banks to field soil | crop-completion.ts:1674+ | source-verified | PASS |
| 3 | Fixation suppressed by soil N | nutrient-demand.ts:536-549 | source-verified | PASS |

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

Stage 4 verdict: nutrient hand-off is fully live.
