# Term loan — Stages 1–3: identity/terms, opening/eligibility, pricing math

Overall for this group: **Fully functional** for the normal path (with a caveat on refinance in stage 2).

## Evidence matrix

| Stage | Public tool / schema | Registration & availability | Handler | Engine mutation | Night caller | Persisted state & invariants | Observation | Ledger / NAV | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 Identity/terms | `request_credit` (phase `M/A/E`); `get_credit_status`; `get_lender_status` | `financeCreditToolEntries` (`finance-credit.ts:152`); `request_credit` wrapped by `guardedFinanceCreditToolEntries` (`finance.ts:288-320`) | registry closures; `creditDecision` (`credit.ts:259`) | reads persisted rating, filed documents, pending disbursements | rate applied at disbursement and Night accrual | `creditRateBps` from `DEFAULT_PRIME_PCT` (`credit.ts:769-775,783`); product terms `CREDIT_PRODUCT_TERM_DAYS` (`credit.ts:693-704`) | `get_credit_status` publishes rate/decision/nextDue; `get_lender_status` lists each `termLoans` record (`finance.ts:1465-1471`) | rate posted from state | `credit.ts:259,693,769,783`, `finance-credit.ts:156` | source-verified |
| 2 Opening/eligibility | `request_credit`; `refinance_loan` | phase `M/A/E`; duplicate pending product rejected (`finance-credit.ts:191-208`); D-rating denied (`finance-credit.ts:130-148`) | `issueTermLoan` | validates terms, rejects duplicate id (`finance.ts:417-435`), applies standing factor to bps (`436-445`), posts cash/term_loan | `settleDueCreditDisbursements` (`lending-night.ts:103`) | scheduled item removed, rate/pledge funds keys cleaned, `CREDIT_DISBURSED` notice (`finance.ts:764-815`) | approval/denial reason and lag published | balanced cash debit / term_loan credit (`finance.ts:458-469`) | `finance.ts:413-474,733-818` | source-verified |
| 3 Pricing/settlement | Night accrual | `interestAccrualNight` | `accrueTermLoanInterest` | per loan `round(balance*bps/(10000*365))` capitalized into balance (`finance.ts:486-492`) | `lending-night.ts:100` | interest/term_loan posting; balance grows | not directly surfaced per loan beyond `get_lender_status` | balanced (`finance.ts:500-523`) | `finance.ts:477-527` | source-verified |

## Trace
1. **Terms:** caller-supplied `rating`, `primePct`, `guaranteePct`, `downPaymentPct` etc. are collected into `ignoredArgs` (`finance-credit.ts:210-232`); underwriting uses persisted rating and `DEFAULT_PRIME_PCT`. Principal is capped by `creditProductCapCents` (`finance-credit.ts:256-257`).
2. **Opening:** a rejected request returns the unchanged state; an approved one schedules a disbursement. At disbursement `issueTermLoan` re-validates due dates, rejects duplicate ids, and applies `lenderStandingTermFactor`. `hasPendingCreditDisbursement` prevents a second pending loan per product (`credit.ts:887-896`).
3. **Pricing:** rate is stored at approval and re-priced per loan at accrual. All cents are integers via `Math.round`.
