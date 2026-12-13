# Stage 4 - Deferred pay and term loans

Do these post through the ledger and remain reconciled until their Night settle point?

## What works

- Term loans post through the ledger: `issueTermLoan`, `accrueTermLoanInterest`, `serviceDueTermLoans` (`src/farmbench/engine/finance.ts`, cited by `lat.md/finance.md#Credit and debt`), and cash is synced from the journal at `finance.ts:191` (`cashCents: accountBalanceCents(posted.ledger,'cash')`).
- The hub reconciles the `term_loan` account against the sum of `finance.termLoans[].balanceCents` (`invariants.ts:1166-1174`), so a loan balance cannot drift from its account undetected.
- Deferred-pay receivables are posted as above and settled at the due day; the contract keeps `receivableCents` until settlement (`marketing-contracts.ts:900-910`).
- Term-loan records are bounded (id, positive balance, rate, due year/day 1..365) by `assertFinance` (`invariants.ts:1178-1194`).

## What is missing

- `L-02` (Medium): only `term_loan` is reconciled. `finance.operatingLineCents` is never compared with the `operating_loan` account, `finance.debtCents` is compared with nothing, and `taxPrepaidCents` / `taxLastFiled` / `taxAuditedYear` / `TermLoanState.microInterestChargedThroughDay` are unvalidated (`invariants.ts:1137-1233`; `finance-state.ts:10-26`). A persisted operating-line or debt figure can therefore disagree with the journal while every current check passes.
- The emergency micro-loan interest marker (`microInterestChargedThroughDay`) gates a once-per-10-day charge (`lat.md/finance.md#Credit and debt`); with no invariant bounding it, a corrupt future value silently suppresses interest.

## Exact fix

In `assertLedger`, require `accountBalanceCents(ledger,'operating_loan') === finance.operatingLineCents` and `finance.debtCents === finance.operatingLineCents + sum(termLoans.balanceCents)`; in `assertFinance`, validate the optional tax fields and `microInterestChargedThroughDay` as non-negative safe integers bounded by the current absolute day.

## Verdict

Partially functional: term loans reconcile, the operating line and aggregate debt do not.
