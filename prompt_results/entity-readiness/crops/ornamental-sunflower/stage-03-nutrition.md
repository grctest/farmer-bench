# Stage 3 — Nutrition: good and bad

## Claim under audit

Verify nutrient uptake/removal and no oilseed 50 lb/ac substitution.

## End-to-end trace (direct source read; runtime not re-probed)

| Trace field | Current-source finding |
| --- | --- |
| Public tool / action + schema | `apply_fertilizer` / `get_field_status` |
| Registration + availability predicate | field-work registry |
| Handler | crop-nutrients.ts:187,336; nutrient-demand.ts:276-289,381-393 |
| Engine mutation | Stand/soil N/P/K mutate at cut |
| Scheduler / Night caller | Fertilizer work order binds spreader |
| Persisted state + invariants | Soil pool; per-bunch removal rows |
| Observation / alert | get_field_status publishes stress |
| Ledger / NAV settlement | Fertilizer cost posts |
| Exact source symbols | sunflower_flowers.json:41; nutrient-demand.ts:381-393; crop-completion.ts:1349 |
| Evidence class | source-verified |

## Evidence matrix

| # | Claim checked against current source | Exact symbol / location | Evidence class | Result |
| --- | --- | --- | --- | --- |
| 1 | 95 lb N/ac reference present | sunflower_flowers.json:41 | source-verified | PASS |
| 2 | Per-bunch removal wired | nutrient-demand.ts:381-393 | source-verified | PASS |
| 3 | No oilseed test-weight basis applied | flower-contract.ts:25-26; nutrient-demand.ts yieldUnit bunch | source-verified | PASS |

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

Stage 3 verdict: nutrition uses the stem/bunch basis.
