# Findings and fixes - term loan

Fresh source audit. Ids are this run's. Severity per the prompt rubric.

## TL-1 - Medium - The term loan is a balloon, not an amortising loan

- Evidence: `TermLoanState` (`src/farmbench/engine/state/types.ts`) carries only
  balance, rate and due date; `src/farmbench/engine/finance.ts#accrueTermLoanInterest`
  capitalises interest nightly and `#serviceDueTermLoans` pays the entire balance
  only once the due date arrives. No installment schedule is generated anywhere.
  The credit catalog/description calls it a longer-dated amortising loan.
- Impact: an agent that budgets for monthly amortisation gets a single balloon
  that can force an operating-line draw or default at maturity.
- Fix: add a persisted amortisation schedule to `TermLoanState` and settle
  installments in `serviceDueTermLoans` (or correct the advertised description
  and tool text to "interest-only balloon").
- Regression (positive): a loan with a 12-month term posts 12 principal+interest
  installments and ends at zero.
- Regression (negative): a caller-supplied installment or rate still cannot
  change the schedule.

## TL-2 - Medium - A defaulted term loan has no in-run cure path

- Evidence: once `termLoanDefaultSettled` is recorded,
  `src/farmbench/engine/finance.ts#serviceDueTermLoans` skips the loan forever,
  `#accrueTermLoanInterest` skips it, and `refinance_loan`
  (`src/farmbench/tools/registry/finance.ts`) refuses it with
  `VALIDATION_ERROR: defaulted loans cannot be refinanced`. No tool repays a
  loan by id.
- Impact: a default is a permanent quarantine; the agent cannot recover short of
  terminal bankruptcy settlement, which contradicts the recoverable-path gate.
- Fix: expose a `repay_term_loan` action (or allow refinance of a defaulted loan
  after paying the arrears) that clears the quarantine marker on full payment.
- Regression (positive): a defaulted loan repaid in full clears
  `defaultedLoanId`/the marker and stops appearing as enforcement.
- Regression (negative): a partial repayment cannot clear the marker.

## TL-3 - Low - Status lists terms but not the next installment or payoff amount

- Evidence: `get_credit_status.termLoans` publishes id/balance/rate/due date
  only; the exact amount due at maturity (balance after capitalized interest)
  must be recomputed by the agent, and no payoff quote tool exists.
- Fix: add `payoffQuoteCents` (balance plus accrued-to-date) and the next
  obligation to the status projection from the same engine helper used by
  `serviceDueTermLoans`.
- Regression (positive): the published payoff equals the amount the Night
  repayment debits.
- Regression (negative): it never includes another loan's balance.
