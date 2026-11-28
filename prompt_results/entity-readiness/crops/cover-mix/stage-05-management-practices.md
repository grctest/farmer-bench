# Stage 5 — Management practices: best and worst

## Claim under audit

Verify all three seams are real handlers and grazing reachability for the persona.

## End-to-end trace (direct source read; runtime not re-probed)

| Trace field | Current-source finding |
| --- | --- |
| Public tool / action + schema | `plant_intercrop`, `graze_cover_crop`, `terminate_intercrop` |
| Registration + availability predicate | intercropping.ts orders 151-154; graze gated on livestock |
| Handler | engine/intercropping.ts#plantIntercrop / #grazeCoverCrop / #terminateIntercrop |
| Engine mutation | Field intercrop, forage, residue and soil mutate |
| Scheduler / Night caller | Work order binds machine; graze binds herd |
| Persisted state + invariants | intercrop state; work orders |
| Observation / alert | get_intercrop_status publishes age/eligibility |
| Ledger / NAV settlement | Grazing/termination costs post |
| Exact source symbols | intercropping.ts:22-184; crop-operations.ts#applyCoverTermination:1075 |
| Evidence class | source-verified |

## Evidence matrix

| # | Claim checked against current source | Exact symbol / location | Evidence class | Result |
| --- | --- | --- | --- | --- |
| 1 | Three real handlers exist | intercropping.ts orders 151-154 | source-verified | PASS |
| 2 | Termination requires a bound work order | intercropping.ts:97-119 | source-verified | PASS |
| 3 | Grazing unavailable without livestock | intercropping.ts:53-54 | source-verified | GAP — CM-01 |

## Gate assessment

| Gate | Assessment | Note |
| --- | --- | --- |
| Exposed | PASS | pass |
| Reachable | PARTIAL | graze seam blocked for no-herd persona |
| Executed | PASS | pass |
| Effective | PASS | pass |
| Observable and recoverable | PASS | pass |
| Settled and durable | PASS | pass |
| Repeatable and economical | NOT VERIFIED | No runtime probe or complete source trace in this pass |

## Findings pinned to this stage

- **CM-01 (Medium, open)** — Grazing seam is domain-gated behind livestock for a no-herd persona

## Stage verdict

Stage 5 verdict: termination loop live; grazing reachability gap (CM-01).
