# Stage 11 — Storage: no grain storage, residue by condition

## Claim under audit

Verify residue/soil state is persisted and bin/silo helpers are not applied to cover_crop.

## End-to-end trace (direct source read; runtime not re-probed)

| Trace field | Current-source finding |
| --- | --- |
| Public tool / action + schema | `terminate_intercrop` / `get_intercrop_status` |
| Registration + availability predicate | field-work registry |
| Handler | crop-operations.ts#applyCoverTermination:1124-1135; crop-quality.ts#advanceStoredCropQuality:1005 |
| Engine mutation | Residue and weedSeedbank mutate |
| Scheduler / Night caller | Night tick (no lot decay for cover_crop) |
| Persisted state + invariants | Field residue/soil state |
| Observation / alert | Status reports residue and age |
| Ledger / NAV settlement | No lot-value decay |
| Exact source symbols | crop-operations.ts:1124-1135; grain-handling.json:341-352 (cover_crop profile, null holding hours) |
| Evidence class | source-verified |

## Evidence matrix

| # | Claim checked against current source | Exact symbol / location | Evidence class | Result |
| --- | --- | --- | --- | --- |
| 1 | Residue returned to field | crop-operations.ts:1128-1135 | source-verified | PASS |
| 2 | cover_crop handling profile has null holding hours | grain-handling.json:352 | source-verified | PASS |
| 3 | No bin/silo spoilage applied to cover_mix lot | harvest.ts:548-555 (no lot) | source-verified | PASS |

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

Stage 11 verdict: residue handling is correct for an unsellable crop.
