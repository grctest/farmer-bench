# Term loan — findings and fixes

Severity legend as in the brief. **Counts: Critical 0 · High 0 · Medium 2 · Low 2.**

---

## TL-F1 (Medium) — A defaulted term loan is never removed or cured; default consequences re-apply every Night

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/finance.ts:630-636` (`serviceDueTermLoans`), `:540-550` (`recordLoanDefaultConsequences`), `src/farmbench/engine/credit.ts:540-550`.
- **Why it matters:** on a due loan with insufficient cash, the function records a rating event and a reputation hit, sets `defaultedLoanId`, and **returns**. The loan remains in `finance.termLoans` with the same due date, so the next Night repeats the same branch: another rating event and another 25/30-point reputation hit, plus continued interest capitalization. There is no engine path (only terminal bankruptcy via `bankruptcyReason`/`LOAN_DEFAULT`, `credit.ts:147`) that removes it, and `refinance_loan` explicitly refuses a defaulted loan (`finance.ts:580-586`). The result is compounding penalties and a stuck liability.
- **Exact fix:** in `serviceDueTermLoans`, on default mark the loan once (e.g. `defaulted: true` or move it to a `defaultedLoans` list) and skip it on later Nights; or settle it through a loss/accounts-payable posting and terminal settlement. Guard `recordLoanDefaultConsequences` with an idempotency key per loan id.
- **Regression scenarios:**
  - Positive: a loan due today with zero cash and zero line produces exactly one `LOAN_DEFAULT` rating event and one reputation hit after ten Nights.
  - Negative: a loan that was never due is untouched by the default branch, and a second Night with the same defaulted loan posts no additional interest or reputation change.

## TL-F2 (Medium) — `refinance_loan` capitalizes a fee, steps the rate, and extends a year without horizon or duplicate-id checks of `issueTermLoan`

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/tools/registry/finance.ts:566-686`.
- **Why it matters:** the handler builds the replacement directly instead of calling `issueTermLoan`, so it bypasses the standing factor and the duplicate-id guard that the engine path enforces (`finance.ts:433-445`). It extends `dueYearIndex` by one year with no horizon check, and the fee is capitalized into the balance and posted as `interest` debit / `term_loan` credit (`finance.ts:645-661`). The sequence id makes collisions unlikely, but the economics are caller-repeatable across the `-refi-` lineage guard only until the id contains `-refi`.
- **Exact fix:** route the replacement through a shared `issueTermLoan`-style constructor that validates ids, applies `lenderStandingTermFactor`, and rejects maturities beyond the run horizon; or add explicit `hasPending`/duplicate checks and a horizon guard before constructing the replacement.
- **Regression scenarios:**
  - Positive: refinancing a 100000c loan at 8% produces a replacement with balance `100000 + max(1, round(100000*feePct))`, a due date exactly one year later, and a balanced ledger.
  - Negative: a replacement whose due date would exceed the horizon is rejected with a specific code and no ledger posting.

## TL-F3 (Low) — `get_credit_status` does not expose per-loan balances or maturities

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/tools/registry/finance.ts:1078-1256`.
- **Why it matters:** the tool reports an aggregate pending disbursement and a `nextDue` obligation, but per-loan balance/bps/due are only on `get_lender_status` (`finance.ts:1465-1471`). An agent using only the named credit-status tool cannot see its term debt.
- **Exact fix:** add `termLoans` and `defaultedLoanId` to `get_credit_status` output (reuse the `get_lender_status` mapping).
- **Regression scenarios:**
  - Positive: after one disbursement, `get_credit_status` lists the loan id, balance and due date.
  - Negative: a caller-supplied `termLoans` argument is ignored.

## TL-F4 (Low) — Terminal accrued-interest estimate can double count capitalized interest

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/scoring.ts:1341-1349` (`accruedLiabilitiesCents`).
- **Why it matters:** term-loan interest is capitalized into `balanceCents` every Night (`finance.ts:486-492`), yet terminal settlement adds an approximate full-year interest (`balance * bps / 10000`) on that already-grown balance. This subtracts an estimate rather than a posted amount, so the payout can be understated relative to the journal.
- **Exact fix:** derive accrued interest from the ledger `accrued_interest`/`interest` accounts, or track an explicit `accruedInterestCents` on the loan, instead of re-estimating from the balance.
- **Regression scenarios:**
  - Positive: the terminal payout identity `payout === liquidation.total - clawback - interest - tax` holds with `interest` equal to posted accrued interest.
  - Negative: a loan whose interest was already capitalized does not have that interest subtracted twice.
