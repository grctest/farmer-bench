# Stage 1 — Identity and terms (`term loan`)

**Stage verdict: Functional (source-verified).**

| Gate | Evidence |
|---|---|
| Tools | `get_credit_status`, `get_lender_status`, `request_credit` (term products), `refinance_loan` (finance.ts:437), `borrow_operating_line`. |
| Registration | One entry each; generated closed schemas admit `loanId`, `product`, `amountCents`, `collateralId`, `rating`, `primePct`. |
| Handler | `request_credit` rejects products outside the published set (`finance-credit.ts:150-162`), derives rating/prime from state (`:178-181`), caps amount (`:219-220`), computes `creditDecision` (`:245-273`), engine rate `creditRateBps` (`:308-312`). |
| Engine | `issueTermLoan` validates terms and posts cash/term_loan pair (`finance.ts:370-421`); `REFINANCE_FEE_PCT = 0.01`, `REFINANCE_RATE_STEP_UP_BPS = 100` (`lender.ts:22,25`). |
| Scheduler/Night | `settleDueCreditDisbursements` issues the approved loan at the stored rate (`finance/lending-night.ts:89`); `accrueTermLoanInterest` and `serviceDueTermLoans` (`:86,88`). |
| State/invariants | `finance.termLoans` uniqueness checked by `issueTermLoan` (`:390-392`) and invariant hub. |
| Observation/alert | Status publishes `rateBps`, `primePct`, `disbursementDay`, `loanId`, `ignoredArgs`. |
| Ledger/NAV | One balanced cash/term_loan posting per issued loan; debt in NAV liabilities. |
| Symbols | `finance.ts#issueTermLoan`; `credit.ts#creditDecision/#creditRateBps`; `lender.ts#REFINANCE_FEE_PCT`. |

**Evidence matrix:** terms state-derived at the public tool — source-verified; a caller-supplied `rate`/`primePct` is echoed as ignored (`finance-credit.ts:180-195`) — source-verified. Note: the engine `issueTermLoan` itself accepts explicit terms, but no public handler passes caller terms through.

**No finding at this stage.** **Regressions:** positive — approved equipment_term loan uses prime + rating spread; negative — caller `rateBps` override is ignored and cannot change the posted debt.
