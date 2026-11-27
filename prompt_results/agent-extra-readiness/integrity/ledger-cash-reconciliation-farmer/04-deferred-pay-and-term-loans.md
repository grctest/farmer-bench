# Stage 4 — Deferred pay and term loans

## Question

Do deferred pay and term loans post through the ledger and remain reconciled until Night?

## Intended contract

`lat.md/finance-night.md`: deferred pay and term loans stay reconciled until their Night settle point.

## Evidence

- **Source-verified:** `src/farmbench/engine/state/invariants.ts#assertLedger:991-999` compares `accountBalanceCents(ledger,'term_loan')` with `sum(finance.termLoans[].balanceCents)` and throws `ledger term loans must equal the finance loan balances`. `assertFinance:1004-1019` validates each loan's safe-integer balance/interest/due date.
- **Source-verified gap:** deferred-pay receivables are not part of `assertLedger` (Stage 3). The direct hub call with a term-loan-mismatched state was not probed, but the code path is explicit.
- **Runtime-probed:** normal postings in `out-integ.json` preserved cash equality; no loan posting was exercised here.

## Verdict

**Term loans are guarded; deferred pay is not.** Finding F3 in [findings-and-fixes.md](findings-and-fixes.md).
