# Stage 10 - Settlement, ledger and NAV

Verdict: **Functional.** Purchases, fees, repairs and loans post once through the ledger, and scoring counts the machine and the loan.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Purchase posts through `postLedgerEntry` | `registry/machinery.ts` buy ledger posting | source-verified |
| Option price is included in the purchase | `costCents = price + optionsAdjust.priceCents` (`:909-915`) | source-verified |
| Financing issues a real term loan | `dealerFinancingTerms` -> term loan with rate, term and lag (`:1102-1130`) | source-verified |
| Loan liability is counted by scoring | `scoring.ts:859-866` term-loan balances | source-verified |
| Machine asset is counted by scoring | machinery bucket in `computeNav` | source-verified |
| Repair charge posts once | `machineRepairQuote.totalCents` -> ledger | source-verified |
| Relist fee posts once | `feeAlreadyPaid` guard (`machinery-auction.ts:448-450`) | source-verified |
| Cash recomputed from the ledger | handlers set `cashCents` from `accountBalanceCents` | source-verified |
| State persists across ticks and years | machines and term loans are ordinary state | source-verified |

## Trace

Handler -> ledger -> cash -> `computeNav`/`scoreFarmRun`; delivery state persists on the machine.

## Notes

- No second charge path for the same order was found (idempotent replay marker).
