# Stage 8 — Harvest timing: termination, not grain harvest

## Claim under audit

Verify termination bonds a machine and changes soil/residue state, not a notice.

## End-to-end trace (direct source read; runtime not re-probed)

| Trace field | Current-source finding |
| --- | --- |
| Public tool / action + schema | `terminate_intercrop` / `get_intercrop_status` |
| Registration + availability predicate | intercropping.ts order 153 |
| Handler | engine/intercropping.ts#terminateIntercrop; crop-operations.ts#applyCoverTermination |
| Engine mutation | Stand cleared; soil N and residue mutate |
| Scheduler / Night caller | Termination work order binds machine |
| Persisted state + invariants | Field soil/residue/weedSeedbank; history row |
| Observation / alert | terminationEligibility + alerts |
| Ledger / NAV settlement | Service credit posts once |
| Exact source symbols | intercropping.ts:87-121; crop-operations.ts:1075-1187 |
| Evidence class | source-verified |

## Evidence matrix

| # | Claim checked against current source | Exact symbol / location | Evidence class | Result |
| --- | --- | --- | --- | --- |
| 1 | Termination handler is real, not a notice | intercropping.ts:116-119 | source-verified | PASS |
| 2 | Termination changes soil/residue/weed state | crop-operations.ts:1124-1135 | source-verified | PASS |
| 3 | Service credit watermark | crop-operations.ts:1140-1185 | source-verified | PARTIAL — CM-03 |

## Gate assessment

| Gate | Assessment | Note |
| --- | --- | --- |
| Exposed | PASS | pass |
| Reachable | PASS | pass |
| Executed | PASS | pass |
| Effective | PASS | pass |
| Observable and recoverable | PASS | pass |
| Settled and durable | PARTIAL | CM-03 |
| Repeatable and economical | NOT VERIFIED | No runtime probe or complete source trace in this pass |

## Findings pinned to this stage

- **CM-03 (Low, open)** — Service-credit watermark is field-year, not a general once-per-crop guard

## Stage verdict

Stage 8 verdict: termination economics live; replay guard is field-year only (CM-03).
