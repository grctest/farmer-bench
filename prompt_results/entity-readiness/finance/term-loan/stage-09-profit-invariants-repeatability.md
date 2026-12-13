# Stage 9 - Profit, invariants and repeatability

Verdict: **Not verifiable** for economics/repeatability (source-only; no fixed-seed run).

## Evidence matrix

| Gate | Evidence | Class | Verdict |
| --- | --- | --- | --- |
| Balanced ledger | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `#assertLedgerBalanced` | source-verified | Pass |
| Invariants post-invoke | `src/farmbench/runner/dispatcher.ts` -> `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | source-verified | Pass |
| NAV counts the loan liability once | `src/farmbench/engine/scoring.ts#collectRawSums` (`termLoanDebt`), `#assembleNav` | source-verified | Pass |
| Interest posts once per Night | `accrueTermLoanInterest` single posting | source-verified | Pass |
| Land-mortgage twin not double counted | `isLandMortgageLoanId` exclusion in `collectRawSums` | source-verified | Pass |
| Second-year persistence | `termLoans`, `defaultedLoanId`, reputation are persisted state | source-only | Not verified |
| 365-day terminal state | no run | - | Not verified |
| Economics | no run | - | Not established |

## Economics

Source-derived rate band: prime 8.0% + 2.5-6.0% spread (rating) x standing factor;
the refinance adds 100 bps per roll and a capitalized fee
(`REFINANCE_FEE_PCT`). Whether a financed asset out-earns the loan is not
established by source.

## Repeatability

Loans are one-year instruments; a second year re-issues or refinances. No runtime
repeat was executed.
