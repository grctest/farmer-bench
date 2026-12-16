# Stage 2 — Opening and eligibility (term loan)

Verdict: **Fully functional**. Evidence class: **source-verified**.

| Gate | Evidence | Result |
|---|---|---|
| Eligibility | `creditProductAvailable` + `creditDecision` in `src/farmbench/tools/registry/finance-credit.ts#request_credit`; D rating denied via `deniedForRating` | Pass |
| Capacity | `creditProductCapCents`, `COMMERCIAL_CREDIT_MAX_CENTS`, pending-disbursement dedupe (`DUPLICATE_CREDIT_REQUEST`, `DUPLICATE_FINANCING`) | Pass |
| Cash posts once | Guarantee fee posts once guarded by `guarantee_fee_paid:<id>`; principal is credited at disbursement by `issueTermLoan` | Pass |
| Unique id | `CRD-<year>-<day>-<sequence>` via persisted `credit_request_seq` and `uniqueId`; loan id `CREDIT_LOAN_PREFIX + product + item.id`; `issueTermLoan` rejects a duplicate id | Pass |
| Rejected opening posts nothing | Denial returns original state except the recorded commercial-denial marker (intended); `INSUFFICIENT_FUNDS` and `LEAD_TIME_EXCEEDS_HORIZON` post no fee | Pass |

Trace: `request_credit` → scheduled `CREDIT_DISBURSEMENT_KIND` item → `src/farmbench/engine/finance/lending-night.ts#interestAccrualNight` → `settleDueCreditDisbursements` → `issueTermLoan`. No finding.
