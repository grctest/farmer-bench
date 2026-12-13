# Stage 4 - Nightly life and deadlines

Verdict: **Partial** (source-verified). Nightly interest and the due-day settlement run in the finance Night chain, with a specific due date and a remembered default. A defaulted loan is permanently quarantined, so the "missed deadline" path has no agent-driven recovery.

## Evidence matrix

| Gate | Evidence | Class | Verdict |
| --- | --- | --- | --- |
| Nightly accrual | `src/farmbench/engine/finance/lending-night.ts#interestAccrualNight` -> `src/farmbench/engine/finance.ts#accrueTermLoanInterest` | source-verified | Pass |
| Due-day servicing | `#serviceDueTermLoans` (sorted by due date, draws the line if cash is short, pays or defaults) | source-verified | Pass |
| Specific deadline | `TermLoanState.dueYearIndex/dueDay`; surfaced by `get_upcoming_obligations` and `get_credit_status` | source-verified | Pass |
| Default consequences once | `#recordLoanDefaultConsequences`, `term_loan_default_settled:<id>` marker, `defaultedLoanId` | source-verified | Pass |
| Missed deadline non-destructive | no cash seized; balance stays a liability | source-verified | Pass |
| Recovery/cure after default | `serviceDueTermLoans` skips a defaulted loan forever; `refinance_loan` refuses it; no repayment-by-id tool exists | source-verified | **Fail** |
| Interest stops on a defaulted loan | accrual skips `termLoanDefaultSettled` loans | source-verified | Pass (by design) |

## Trace

Night order -> `interestAccrualNight` -> `serviceDueTermLoans` -> repayment ledger or default record -> `defaultedLoanId` -> `get_credit_status`/`get_lender_status` -> `bankruptcyReason`/`get_insolvency_status` at the terminal boundary.

## Findings

- `TL-2` (Medium): no cure path for a defaulted term loan.
