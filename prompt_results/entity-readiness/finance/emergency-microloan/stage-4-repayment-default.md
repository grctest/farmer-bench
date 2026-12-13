# Stage 4 - Repayment and default

Evidence class: source-verified unless labelled otherwise. Runtime: not re-probed.

## Repayment

`serviceDueTermLoans` (`finance.ts`, called from `interestAccrualNight`) walks term loans in
due order. For a due micro loan:
1. If a default marker already names it, skip (one default event per loan id).
2. If cash is short, it may borrow from the operating line up to available credit.
3. If cash still cannot cover `balanceCents`, it records a default
   (`recordLoanDefaultConsequences`, `defaultedLoanId`, and a
   `term_loan_default_settled:<id>` funds marker) and continues - no throw.
4. Otherwise it removes the loan and posts a balanced repayment
   (`term_loan` debit / `cash` credit).

## Default consequences

- The default is remembered (marker + `defaultedLoanId`), reputation/failure consequences are applied, and the loan stops accruing period charges (`termLoanDefaultSettled` is checked by both the micro and term accrual passes).
- The readout is specific (`get_insolvency_status`, notices) and the Night does not crash.
- The loan remains on the books as a stuck liability until resolved by the failure/recovery machinery.

## Boundaries

- A late draw whose due day wraps into the next year discloses `MICRO_LOAN_CROSS_YEAR` and stores the wrapped due date, so the year boundary does not hide it.
- Repayment on the due day happens after that night's period charge (the charge runs first), which is the documented period arithmetic.

## Evidence matrix

| Claim | Evidence | Class |
| --- | --- | --- |
| Due-day servicing | `finance.ts#serviceDueTermLoans` | source-verified |
| Default is remembered once | default marker + `defaultedLoanId` | source-verified |
| Default stops accrual | `termLoanDefaultSettled` in both accrual passes | source-verified |
| Cross-year due is disclosed | `requestEmergencyMicro` notice | source-verified |

## Verdict

Fully functional.
