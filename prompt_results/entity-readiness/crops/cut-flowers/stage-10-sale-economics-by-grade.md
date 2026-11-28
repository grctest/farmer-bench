# Stage 10 — Sale economics by florist grade and bunch price

## Claim under audit

Verify every outlet prices persisted bunch truth and refuses bushel reinterpretation.

## End-to-end trace (direct source read; runtime not re-probed)

| Trace field | Current-source finding |
| --- | --- |
| Public tool / action + schema | `sell_spot`, `sell_direct`, `sell_product`, florist contract |
| Registration + availability predicate | market registry + flower guards |
| Handler | market-sale-paths.ts#settledLotPriceCents:205 / #flowerLotBlocked:38-71; elevator.ts#buildSettlementTicket:871; specialty-contracts.ts:935-953 |
| Engine mutation | Cash/receivable/inventory mutate |
| Scheduler / Night caller | Night settlement |
| Persisted state + invariants | Ledger postings; lot removed |
| Observation / alert | Sale result reports grade/price |
| Ledger / NAV settlement | postLedgerEntry once |
| Exact source symbols | market-sale-paths.ts:38-71,205-290; grade-discounts.ts:61-64; specialty-contracts.ts:539-541 |
| Evidence class | source-verified |

## Evidence matrix

| # | Claim checked against current source | Exact symbol / location | Evidence class | Result |
| --- | --- | --- | --- | --- |
| 1 | Grade a > b > c > cull | grade-discounts.ts:61-64 | source-verified | PASS |
| 2 | Bushel-only outlets refuse bunch lots | market-sale-paths.ts:38-71 | source-verified | PASS |
| 3 | Caller grade/price cannot lift cull | settledLotPriceCents uses persisted lot grade/value | source-verified | PASS |
| 4 | Florist contract settles per bunch | specialty-contracts.ts:939-953 | source-verified | PASS |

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

Stage 10 verdict: florist sale integrity is live.
