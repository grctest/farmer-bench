# Stage 3 — Pricing and settlement math (term loan)

Verdict: **Fully functional**. Evidence class: **source-verified**.

| Gate | Evidence | Result |
|---|---|---|
| Rate persisted, not caller | `request_credit` writes `creditDisbursementRateKey(id)`; settlement reads it, falling back to `creditRateBps(product,'C',DEFAULT_PRIME_PCT)` | Pass |
| Standing prices the term | `src/farmbench/engine/finance.ts#issueTermLoan` multiplies `annualInterestBps` by `lenderStandingTermFactor` | Pass |
| Integer cents | Daily accrual `round(balance * bps / (10000*365))` in `#accrueTermLoanInterest` | Pass |
| Balanced posting | Interest debit `interest` / credit `term_loan`; principal debit `cash` / credit `term_loan` | Pass |
| Repayment order | `repay_term_loan` engine path pays accrued charge before principal, returns portions and `remainingCents` | Pass |

Trace: `src/farmbench/engine/finance.ts#accrueTermLoanInterest`, `#settleDueCreditDisbursements`, `#repayTermLoan`; `src/farmbench/engine/credit.ts#creditRateBps`. No finding.
