# Stage 10 — Sale economics by quality grade

## Claim under audit

Verify GRADE_DISCOUNTS, settledLotPriceCents and buildSettlementTicket at every outlet.

## End-to-end trace (direct source read; runtime not re-probed)

| Trace field | Current-source finding |
| --- | --- |
| Public tool / action + schema | `sell_spot`, `sell_direct`, `sell_product`, contract outlets |
| Registration + availability predicate | market registry; caller args normalized, price args ignored |
| Handler | market-sale-paths.ts#settledLotPriceCents:205; elevator.ts#buildSettlementTicket:871 |
| Engine mutation | Cash, receivables, inventory decrement |
| Scheduler / Night caller | Night settlement runs sale postings |
| Persisted state + invariants | Ledger postings; lot removed from inventory |
| Observation / alert | Sale result reports price and grade |
| Ledger / NAV settlement | postLedgerEntry cash/receivable; NAV cash rises once |
| Exact source symbols | market-sale-paths.ts:128-129,205-290; grade-discounts.ts:21-65; timing-curves.ts#contractSettlementMode:1027 |
| Evidence class | source-verified |

## Evidence matrix

| # | Claim checked against current source | Exact symbol / location | Evidence class | Result |
| --- | --- | --- | --- | --- |
| 1 | Every outlet reads settledLotPriceCents | market sale registry / elevator.ts:871 | source-verified | PASS |
| 2 | Caller price cannot override | settledLotPriceCents uses market + lot truth only | source-verified | PASS |
| 3 | US No.2/sample earn strictly less | GRADE_DISCOUNTS US No.1=0, US No.2=0.02, sample=0.15 | source-verified | PASS |
| 4 | Value factor 1.15 moves cash | market-sale-paths.ts:274 min() cap | source-verified | GAP — SB-01 |
| 5 | Unsigned coop lot gets 0.8 fallback not a mint | contractSettlementMode:1027; CONTRACT_FALLBACK_FACTOR:1036 | source-verified | PASS |

## Gate assessment

| Gate | Assessment | Note |
| --- | --- | --- |
| Exposed | PASS | pass |
| Reachable | PASS | pass |
| Executed | PASS | pass |
| Effective | PARTIAL | SB-01 |
| Observable and recoverable | PASS | pass |
| Settled and durable | PASS | pass |
| Repeatable and economical | NOT VERIFIED | No runtime probe or complete source trace in this pass |

## Findings pinned to this stage

- **SB-01 (High, open)** — Value-factor upside above the graded coop quote cannot reach cash

## Stage verdict

Stage 10 verdict: gate integrity is good; upside transmission is broken (SB-01).
