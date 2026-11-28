# Stage 12 — Unsellable and failed output

## Claim under audit

Verify fallback grade/contract and invariants prevent cash mint or double sale.

## End-to-end trace (direct source read; runtime not re-probed)

| Trace field | Current-source finding |
| --- | --- |
| Public tool / action + schema | `sell_*`, invariants |
| Registration + availability predicate | market registry; tick invariants |
| Handler | timing-curves.ts#contractSettlementMode:1027; state/invariants.ts#assertStateInvariants; crop-quality.ts:1019+ |
| Engine mutation | Downgraded lot settles lower; no cash mint |
| Scheduler / Night caller | Night settlement/invariants |
| Persisted state + invariants | Ledger/inventory stamps |
| Observation / alert | Specific rejection codes |
| Ledger / NAV settlement | No cash mint |
| Exact source symbols | timing-curves.ts:1016-1036; invariants.ts; grade-discounts.ts:61-64 |
| Evidence class | source-verified |

## Evidence matrix

| # | Claim checked against current source | Exact symbol / location | Evidence class | Result |
| --- | --- | --- | --- | --- |
| 1 | Cull is a graded disposal, not premium | grade-discounts.ts:64 | source-verified | PASS |
| 2 | Rejected work leaves stand intact | crop-completion.ts:1272-1282 | source-verified | PASS |
| 3 | Double-sale guarded | inventory removal + invariants | source-verified | PASS |
| 4 | No cooling gate on failed lots | crop-completion.ts:1326-1385 | source-verified | GAP — CF-04 |

## Gate assessment

| Gate | Assessment | Note |
| --- | --- | --- |
| Exposed | PASS | pass |
| Reachable | PASS | pass |
| Executed | PASS | pass |
| Effective | PARTIAL | partial |
| Observable and recoverable | PASS | pass |
| Settled and durable | PASS | pass |
| Repeatable and economical | NOT VERIFIED | No runtime probe or complete source trace in this pass |

## Findings pinned to this stage

- **CF-04 (Medium, open)** — Post-cut cooling is not a hard gate before the lot is booked

## Stage verdict

Stage 12 verdict: fail-closed; pre-cooling prerequisite still absent.
