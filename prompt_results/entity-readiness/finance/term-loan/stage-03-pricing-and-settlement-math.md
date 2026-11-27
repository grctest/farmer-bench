# Stage 3 — Pricing and settlement math (`term loan`)

**Stage verdict: Functional (source-verified).**

| Gate | Evidence |
|---|---|
| Tools | `request_credit`, `refinance_loan`, `repay_operating_line` (not term principal), `get_credit_status`. |
| Handler | `baseRateBps = creditRateBps(product, rating, DEFAULT_PRIME_PCT)`; guarantee pricing engine-derived (`finance-credit.ts:308-325`); `refinance_loan` computes 1% fee and +100 bps step-up (`finance.ts:458-474`). |
| Engine | `creditRatePct` (`:187-205`), `creditRateBps` (`:677-686`), `guaranteePricingCents` (`lender.ts:1007+`), `issueTermLoan` validates integer cents and dates (`finance.ts:374-389`). |
| Scheduler/Night | `accrueTermLoanInterest` (daily `balance × bps / (10000×365)`, `finance.ts:424+`); `serviceDueTermLoans` (`:543+`); `settlementSweepsNight` chains due-payment helpers (`finance/lending-night.ts:105-144`). |
| State/invariants | Money postings integer and balanced (`ledger.ts:141-168`); loan ids unique. |
| Observation/alert | Quote publishes `rateBps`, `primePct`, `guaranteeFeeCents`, `guaranteedCents`, `cappedFromCents`. |
| Ledger/NAV | Cash debit / term_loan credit on issuance; interest/postings balanced; debt counted as liability. |
| Symbols | `credit.ts#creditRateBps`; `finance.ts#issueTermLoan/#accrueTermLoanInterest/#serviceDueTermLoans`; `lender.ts#REFINANCE_FEE_PCT`. |

**Evidence matrix:** principal/rate/repayment from persisted state — source-verified; no caller rate reaches the public path — source-verified.

**No new finding.** `refinance_loan` bypasses `issueTermLoan` validation and capitalizes the fee into the replacement balance without a cash posting (`finance.ts:465-489`) — documented behavior, recorded as TL-06 (Low).
