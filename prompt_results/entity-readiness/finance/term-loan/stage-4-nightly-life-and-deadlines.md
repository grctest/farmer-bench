# Stage 4 — Nightly life and deadlines (term loan)

Verdict: **Partially functional**. Evidence class: **source-verified**.

| Gate | Evidence | Result |
|---|---|---|
| Nightly accrual | `src/farmbench/engine/finance/lending-night.ts#interestAccrualNight` → `accrueTermLoanInterest` | Pass |
| Due-date service | `#serviceDueTermLoans` pays matured loans from cash, auto-drawing the operating line for the shortfall | Pass (mechanic) |
| Specific deadline | Each `TermLoanState.dueYearIndex/dueDay`; published in `get_credit_status.termLoans` and the 30-day `nextDue` wall | Pass |
| Non-destructive miss | On shortfall: `recordLoanDefaultConsequences`, `defaultedLoanId`, `term_loan_default_settled:<id>` marker; loan stays inspectable and repayable | Pass |
| Default once | Marker prevents repeated rating/reputation hits and further interest accrual on the quarantined loan | Pass |
| Hidden side effect | The auto-draw from the line is not surfaced as a notice or deadline, and does not set the new-debt covenant marker | **Gap (TERM-C)** |

Trace: `#serviceDueTermLoans` → `borrowOperatingLine` → `recordLoanDefaultConsequences`; notices `CREDIT_DISBURSED`.

Finding **TERM-C** (Medium): an agent can have its operating line drawn to service a term loan without a notice; the resulting cash/debt change is only visible in the observation finance block. Fix: emit a bounded `TERM_LOAN_AUTO_DRAW` notice naming the loan, amount and new line balance.
