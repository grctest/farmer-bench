# Stage 3 — Pricing and settlement math (term loan)

Verdict: **pass** — principal, rate and repayment derive from persisted state in integer cents; no caller label reaches cash. Evidence: source-verified; runtime not re-probed.

## Evidence matrix

| Claim | Class | Source symbol | Result |
|---|---|---|---|
| `creditDecision` grants/denies from rating + prereqs | source-verified | `credit.ts:211-310` | pass |
| `creditRateBps`/`DEFAULT_PRIME_PCT` drive rate | source-verified | `credit.ts:625,634`; `finance-credit.ts:288-305` | pass |
| Term interest capitalized nightly in cents | source-verified | `engine/finance.ts#accrueTermLoanInterest:422` | pass |
| Due loans draw line first, then pay once or mark default | source-verified | `engine/finance.ts#serviceDueTermLoans:541-619` | pass |
| Refinance fee/rate are fixed published values (inline) | source-verified | `tools/registry/finance.ts:376,385` | **fail (F-10)** |

## Full trace

- **Public tool/action + schema:** `request_credit`, `refinance_loan`, `repay_operating_line`, `get_lender_status`.
- **Registration/availability:** three finance entries, no availability predicate.
- **Handler:** `finance-credit.ts:288-309` computes `baseRateBps`, guarantee and `rateBps`; `finance.ts:376-388` computes refinance terms.
- **Engine mutation:** `issueTermLoan`, `accrueTermLoanInterest`, `serviceDueTermLoans`, `postLedgerEntry` for refinance fee.
- **Scheduler/Night:** `lending-night.ts#interestAccrualNight:85-89` calls accrue/service/disbursement in fixed order.
- **Persisted state/invariants:** rate key `credit_disbursement_rate:<id>` in `programsState.funds`; term loan balance in `finance.termLoans`.
- **Observation/alert:** `request_credit` reports rate/guarantee data; `get_lender_status` reports current balances.
- **Ledger/NAV:** `term_loan`, `interest`, `cash` postings; NAV counts principal + accrued interest.
- **Fix refs:** F-10 (promote 1%/100bps to named constants), F-13 (standing not applied to terms).
