# Stage 3 - Pricing and settlement math

Verdict: **Partial** (source-verified). Principal, rate and due date come from persisted state and integer cents, and standing prices the rate, but the loan is interest-only with a single balloon rather than the advertised amortising schedule.

## Evidence matrix

| Gate | Evidence | Class | Verdict |
| --- | --- | --- | --- |
| Rate from rating/prime | `src/farmbench/engine/credit.ts#creditRateBps` with `#DEFAULT_PRIME_PCT` | source-verified | Pass |
| Standing prices the rate | `#lenderStandingTermFactor` applied in `src/farmbench/engine/finance.ts#issueTermLoan` (`annualInterestBps * standingFactor`) | source-verified | Pass |
| Integer-cent nightly interest | `#accrueTermLoanInterest`: `round(balance * bps / (10000*365))`, capitalized to `term_loan` | source-verified | Pass |
| Principal is not caller-controlled | `request_credit` caps by product; `issueTermLoan` validates the record | source-verified | Pass |
| Amortising repayment | `TermLoanState` has no payment schedule and `#serviceDueTermLoans` pays the whole balance only on the due date | source-verified | **Fail** |
| Refinance rolls balance + fee | `refinance_loan` posts a fee to `interest`/`term_loan`, one refinance per loan, sequence-derived id | source-verified | Pass |
| Duplicate refinance prevented (TL-06) | `refinance_loan` refuses `loan.id.includes('-refi')` or an existing `${loan.id}-refi-` loan (`ALREADY_REFINANCED`) | source-verified | Pass |

## Trace

`issueTermLoan` -> `finance.termLoans` -> nightly `accrueTermLoanInterest` -> due-day `serviceDueTermLoans` -> ledger repayment or default. `refinance_loan` -> replacement record -> nightly accrual on the new balance.

## Findings

- `TL-1` (Medium): balloon-only term loan contradicts the "amortising" description; no scheduled installments.
