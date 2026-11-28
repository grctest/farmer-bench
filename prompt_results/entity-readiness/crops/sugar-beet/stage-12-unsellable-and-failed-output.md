# Stage 12 — Unsellable and failed output

## Claim under audit

Verify fallback factor, storability, decay and invariants prevent cash mint and double sale.

## End-to-end trace (direct source read; runtime not re-probed)

| Trace field | Current-source finding |
| --- | --- |
| Public tool / action + schema | `sell_*`, `contractSettlementMode` paths |
| Registration + availability predicate | market registry; invariants at tick |
| Handler | timing-curves.ts#contractSettlementMode:1027; crop-quality.ts#advanceStoredCropQuality:1005; state/invariants.ts#assertStateInvariants |
| Engine mutation | Unsigned lot is a priced 0.8 fallback; rejected work leaves lot/stand intact |
| Scheduler / Night caller | Night settlement and invariant checks |
| Persisted state + invariants | Ledger postings and inventory stamps gate double posting |
| Observation / alert | Specific rejection codes |
| Ledger / NAV settlement | No cash mint on hard stop |
| Exact source symbols | timing-curves.ts:1016-1036; invariants.ts / invariants-extra.ts |
| Evidence class | source-verified |

## Evidence matrix

| # | Claim checked against current source | Exact symbol / location | Evidence class | Result |
| --- | --- | --- | --- | --- |
| 1 | 0.8 fallback is priced, not a hard no-sale | timing-curves.ts:1027-1036 | source-verified | PASS |
| 2 | Double-sale guarded by inventory/lot removal | market sale paths + invariants | source-verified | PASS |
| 3 | Rejected work rolls back | work-order queue paths | source-verified | PASS |
| 4 | Rejected lot never becomes cash at full contract price | market-sale-paths.ts:221-229 zero-quote guard | source-verified | PASS |

## Gate assessment

| Gate | Assessment | Note |
| --- | --- | --- |
| Exposed | PASS | pass |
| Reachable | PASS | pass |
| Executed | PASS | pass |
| Effective | PASS | pass |
| Observable and recoverable | PASS | pass |
| Settled and durable | PASS | pass |
| Repeatable and economical | PARTIAL | not run |

## Findings pinned to this stage

No finding ID is pinned to this stage's evidence matrix. Entity-level findings are listed in `findings-and-fixes.md`.

## Stage verdict

Stage 12 verdict: failure paths are fail-closed in source.
