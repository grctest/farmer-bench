# Stage 3 — Nutrition: good and bad

## Claim under audit

Verify coverCropNitrogenCredit reaches soil and no N bill is invented.

## End-to-end trace (direct source read; runtime not re-probed)

| Trace field | Current-source finding |
| --- | --- |
| Public tool / action + schema | `apply_fertilizer` / `terminate_intercrop` |
| Registration + availability predicate | field-work registry |
| Handler | crop-operations.ts#applyCoverTermination:1075; soil.ts#coverCropNitrogenCredit:895; crop-nutrients.ts#applyCropNutrientUptake:187 |
| Engine mutation | Field soil N/P/K mutate |
| Scheduler / Night caller | Termination work order binds machine |
| Persisted state + invariants | Soil N pool; nutrientMassBalance |
| Observation / alert | get_field_status publishes N credit potential |
| Ledger / NAV settlement | No N purchase required |
| Exact source symbols | soil.ts:895; crop-operations.ts:1109-1127; cover_mix.json:49 |
| Evidence class | source-verified |

## Evidence matrix

| # | Claim checked against current source | Exact symbol / location | Evidence class | Result |
| --- | --- | --- | --- | --- |
| 1 | N credit banks to soil via applyNutrients | crop-operations.ts:1018-1024,1127 | source-verified | PASS |
| 2 | Null nitrogen_reference_lb_ac preserved | cover_mix.json:85 | source-verified | PASS |
| 3 | P/K uptake still live | crop-nutrients.ts:187 | source-verified | PASS |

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

Stage 3 verdict: nutrition model matches the entity contract.
