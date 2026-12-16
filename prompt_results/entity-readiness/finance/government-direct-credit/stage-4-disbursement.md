# Stage 4 — Disbursement (government direct credit)

Verdict: **Fully functional**. Evidence class: **source-verified**.

| Gate | Evidence | Result |
|---|---|---|
| One disbursement per product | `hasPendingCreditDisbursement` wrapper returns `DUPLICATE_FINANCING`; the handler also returns `DUPLICATE_CREDIT_REQUEST` | Pass |
| Unique id | `CRD-<year>-<day>-<sequence>` from persisted `credit_request_seq` and `uniqueId` | Pass |
| Documented lag | `creditProcessingLagDays(product, rating)`; due date from `creditAbsoluteDay + lag`; published in the response | Pass |
| Horizon guard | `LEAD_TIME_EXCEEDS_HORIZON` before any guarantee fee posts | Pass |
| One cash posting and debt record | `settleDueCreditDisbursements` → `issueTermLoan` (cash debit / term_loan credit) | Pass |
| Guarantee fee once | `guarantee_fee_paid:<scheduledId>` marker | Pass |

Trace: `request_credit` → scheduled item → `interestAccrualNight` → `settleDueCreditDisbursements` → `issueTermLoan`. No finding.
