# Stage 9 - Profit, invariants and repeatability

Verdict: **Not verifiable** for economics/repeatability (source-only; no fixed-seed run).

## Evidence matrix

| Gate | Evidence | Class | Verdict |
| --- | --- | --- | --- |
| Balanced ledger | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `#assertLedgerBalanced` | source-verified | Pass |
| Invariants post-invoke | `src/farmbench/runner/dispatcher.ts` -> `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | source-verified | Pass |
| NAV includes debt once | `src/farmbench/engine/scoring.ts#collectRawSums` (`debt = finance.debtCents + termLoanDebt`), subtracted in `#assembleNav` | source-verified | Pass |
| Interest posts once per Night | `accrueInterest` single `accrued_interest` credit; repayment clears it first | source-verified | Pass |
| Second-year persistence | `debtCents`, `accrued_interest`, applications, reputation are persisted state | source-only | Not verified |
| 365-day terminal state | no run | - | Not verified |
| Economics | no run | - | Not established |

## Economics

Rate band (source-derived): prime 8.0% + spread 2.5-6.0% x standing factor, so a
neutral-standing A farm pays ~10.5% and a C farm ~14% annual on draws, plus the
emergency micro 8% per 10 days (~292% annualised). Whether a season profits from
the line depends on what the borrowed cash earns; the source cannot establish it.

## Repeatability

The line is a persistent instrument across years (`rolloverOperatingLine` renews
it), so a second season reuses the same position. No runtime repeat was executed.
