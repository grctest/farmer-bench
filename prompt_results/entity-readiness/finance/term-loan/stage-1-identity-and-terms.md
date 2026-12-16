# Stage 1 — Identity and terms (term loan)

Verdict: **Fully functional**. Evidence class: **source-verified**.

| Gate | Evidence | Result |
|---|---|---|
| Exposed | `request_credit`, `repay_term_loan`, `refinance_loan`, `get_credit_status` each registered once in `src/farmbench/tools/registry/finance.ts`/`finance-credit.ts` | Pass |
| Terms state-derived | Principal capped by `creditProductCapCents`, rate from `creditRateBps` + guarantee pricing, persisted under `credit_<scheduledId>_rate_bps` and read by `src/farmbench/engine/finance.ts#settleDueCreditDisbursements` | Pass |
| Caller rate rejected | `request_credit` echoes `rating`, rate/tenor keys, `guaranteePct`, `downPaymentPct` in `ignoredArgs` | Pass |
| Maturity | `CREDIT_PRODUCT_TERM_DAYS[product]` from the persisted product; `issueTermLoan` validates due date is in the future | Pass |
| Status | `get_credit_status.termLoans` publishes id, balance, rate bps, due year/day, `defaultedLoanId`, standing | Pass |

Trace: `src/farmbench/engine/finance.ts#issueTermLoan` → `src/farmbench/engine/ledger.ts#postLedgerEntry` (cash/term_loan); `src/farmbench/engine/credit.ts#creditDecision` at request time. No finding.
