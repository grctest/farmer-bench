# Stage 10 - Settlement, ledger and NAV

Verdict: **Functional.** All lender money movements are balanced ledger postings and the debt they create is counted by NAV and scoring.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Waiver fee posts once per breach set | `lender.ts:1113-1129`; `unpriced` filter `:1099-1107` | source-verified |
| Guarantee fee posts from cash | `finance-credit.ts:468-485` | source-verified |
| Returned-payment fee posts | `finance-credit.ts:1136-1148` | source-verified |
| Reinstatement fee posts | `finance-credit.ts:1285-1301` | source-verified |
| Payoff posts operating principal and syncs debt | `finance-credit.ts:1080-1097` | source-verified |
| Operating-line interest accrues in Night | `finance/lending-night.ts:88-99` -> `finance.ts#accrueInterest` | source-verified |
| Term loans are counted in NAV | `scoring.ts:859-866` (`isLandMortgageLoanId` excluded from double count, other term loans added) | source-verified |
| Debt and obligations are liabilities | `scoring.ts#navLiabilityTotalCents:1433-1436` | source-verified |
| Ledger rejects unbalanced postings | `ledger.ts#postLedgerEntry`; invariant suite includes ledger checks (`state/invariants.ts:1499-1500`) | source-verified |
| Fees and cash use the same tick | handlers set `cashCents = accountBalanceCents(ledger, 'cash')` immediately after posting | source-verified |
| Year-boundary: package/limit keys are per year | `lender.ts#lenderLineLimitFundKey`, `#lenderLineSpreadFundKey` | source-verified |
| Year-boundary: step-up is not per year | `lender_spread_step_up_pts` persists until a clean check | source-verified |

## Trace

Handler -> `postLedgerEntry` (professional_fees/fines/operating_loan vs cash) -> `finance.cashCents` from ledger -> Night interest/settlement -> `computeNav` -> `scoreFarmRun`.

## Notes

- No double-posting was found in the package or covenant paths; breach fees are guarded by year+covenant waiver markers.
- The step-up's cross-year persistence is part of LENDER-01's lifecycle concern rather than a double-post.
