# Stage 2 - Opening and eligibility

Verdict: **Pass** (source-verified). The request path under-writes from persisted rating and filings, schedules one disbursement, and posts cash only when the loan is actually issued; a rejected request posts nothing.

## Evidence matrix

| Gate | Evidence | Class | Verdict |
| --- | --- | --- | --- |
| Eligibility by rating | `src/farmbench/engine/credit.ts#creditDecision` (`requiresRatingB('equipment_term')` -> `RATING_TOO_LOW` for C) | source-verified | Pass |
| Per-product cap | `#CREDIT_PRODUCT_CAPS_CENTS` (commercial 100,000,000c) applied by `request_credit` | source-verified | Pass |
| One pending disbursement per product | `#hasPendingCreditDisbursement` -> `DUPLICATE_CREDIT_REQUEST` with `get_credit_status` | source-verified | Pass |
| Horizon check | `LEAD_TIME_EXCEEDS_HORIZON` before scheduling when lag crosses day 365 | source-verified | Pass |
| Cash posted once at issue | `issueTermLoan`: `cash` debit / `term_loan` credit | source-verified | Pass |
| Rejected request posts nothing | `CREDIT_DENIED`/`VALIDATION_ERROR` return the input state (a denial marker may be recorded by design) | source-verified | Pass |
| Guarantee fee only after checks | fee posted after horizon/eligibility, refused `INSUFFICIENT_FUNDS` without posting if cash is short | source-verified | Pass |
| Unique id | `CRD-<year>-<day>-<sequence>` from persisted `credit_request_seq`; `issueTermLoan` rejects duplicates | source-verified | Pass |
| Dealer-financed machine purchase | `src/farmbench/tools/registry/machinery.ts#buy_machine` (`financed: true`) -> `dealerFinancingTerms` -> `issueTermLoan` | source-verified | Pass |

## Trace

`request_credit` -> `creditDecision` -> scheduled disbursement -> Night `settleDueCreditDisbursements` -> `issueTermLoan` -> ledger + `termLoans`. Alternative: `buy_machine(financed)` issues directly.

## Gaps

None.
