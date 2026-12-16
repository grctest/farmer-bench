# Stage 4 — Repayment and default (emergency microloan)

Verdict: **Fully functional**. Evidence class: **source-verified**.

| Gate | Evidence | Result |
|---|---|---|
| Repayment clears once | `repay_term_loan` pays accrued charge before principal, returns `closed`/`clearedDefault`, marks `term_loan_repaid:<id>` | Pass |
| Cash gate | `INSUFFICIENT_FUNDS` with required/shortfall and `enablingTool: borrow_operating_line` | Pass |
| Due-day servicing | `#serviceDueTermLoans` pays a matured micro from cash (auto-drawing the line if needed) | Pass |
| Missed deadline | One default event (marker `term_loan_default_settled:<id>`), rating/reputation hit, loan quarantined from further interest; non-destructive | Pass |
| Default remembered | `defaultedLoanId` and reputation record persist | Pass |
| Second draw after repayment | Allowed once the open loan is gone; new id from the sequence | Pass |

Trace: `repay_term_loan`; `serviceDueTermLoans`; `recordLoanDefaultConsequences`. No finding (the silent line auto-draw is the shared TERM-C seam).
