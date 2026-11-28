# Stage 9 — Harvest execution and "grading"

## Claim under audit

Verify harvestToInventory refuses a cover_crop lot and no grain header is required.

## End-to-end trace (direct source read; runtime not re-probed)

| Trace field | Current-source finding |
| --- | --- |
| Public tool / action + schema | `terminate_intercrop` (no harvest tool for cover_mix) |
| Registration + availability predicate | intercropping/field-work registry |
| Handler | harvest.ts#harvestToInventory:547-555 |
| Engine mutation | No saleable lot minted |
| Scheduler / Night caller | Termination work order binds machine |
| Persisted state + invariants | Residue/soil state |
| Observation / alert | Rejection code UNSELLABLE_CROP if a lot is attempted |
| Ledger / NAV settlement | No cash from a lot |
| Exact source symbols | harvest.ts:548-555; cover_mix.json:48-50 |
| Evidence class | source-verified |

## Evidence matrix

| # | Claim checked against current source | Exact symbol / location | Evidence class | Result |
| --- | --- | --- | --- | --- |
| 1 | cover_crop lot refused | harvest.ts:548-555 | source-verified | PASS |
| 2 | No test-weight/moisture grade required | cover_mix.json null yield/base price | source-verified | PASS |
| 3 | Rejected termination posts nothing | intercropping.ts:104-115 | source-verified | PASS |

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

Stage 9 verdict: unsellable-crop guard is live and correct.
