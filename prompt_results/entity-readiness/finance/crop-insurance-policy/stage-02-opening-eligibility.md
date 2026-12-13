# Stage 2 - Opening and eligibility

Verdict: **Pass** (source-verified). Enrollment checks the crop profile, coverage level, acres and sales-closing deadline, issues a unique policy id, and a refused enrollment writes nothing.

## Evidence matrix

| Gate | Evidence | Class | Verdict |
| --- | --- | --- | --- |
| Supported crop | `enroll_insurance` -> `RMA_CROP_PROFILES` else `UNSUPPORTED_CROP` with the allowed list | source-verified | Pass |
| Coverage level | 65/75/80/85 only, else `VALIDATION_ERROR` | source-verified | Pass |
| Acres finite and non-negative | `numberArg(insuredAcres)` check | source-verified | Pass |
| Sales-closing deadline | `currentDay > RMA_INSURANCE_DEADLINES.salesClosingDay` -> `DEADLINE_PASSED` | source-verified | Pass |
| Unique id | requested id or `POL-<n>`; duplicate -> `ALREADY_FILED` | source-verified | Pass |
| APH from state | `#aphYieldFromHistory(harvestYieldsBefore(...))` when 4+ years, else catalog replacement yield | source-verified | Pass |
| Premium from catalog | `#rmaInsurancePremiumCents(crop, coverage, acres)` | source-verified | Pass |
| Rejected enrollment posts nothing | error branches return the input state | source-verified | Pass |
| Cancel/renew paths | `action=cancel` (non-refundable, blocks later claims) and `action=renew` (sales-closing bound, coverage starts on renewal day) | source-verified | Pass |

## Trace

`enroll_insurance` -> validations -> policy record appended -> `coverageYearIndex`/`coverageStartDay` stamped -> Night premium billing.

## Gaps

None.
