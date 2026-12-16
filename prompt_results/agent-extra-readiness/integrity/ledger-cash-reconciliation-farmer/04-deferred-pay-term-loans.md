# Stage 4 — Deferred pay and term loans

Question: do these post through the ledger and remain reconciled until their Night settle point?

## What works

- `src/farmbench/engine/finance.ts#issueTermLoan`, `#borrowOperatingLine`, `#serviceDueTermLoans`, `#accrueInterest` and `#syncDebt` all move money through `postLedgerEntry`; `finance.termLoans` is reconciled against the ledger's `term_loan` account by the invariant hub (documented in `lat.md/invariants.md#Invariant hub`: "term loans to `termLoans`").
- The operating-line sweep in `src/farmbench/engine/finance/lending-night.ts#interestAccrualNight` derives cash from the posted entries.

## What is broken or missing

- Nothing; debt and cash share the same journal and the hub checks both the cash equality and the term-loan equality.

## Evidence

- Source-verified: `finance.ts` credit helpers; `invariants.ts#assertLedger`.
