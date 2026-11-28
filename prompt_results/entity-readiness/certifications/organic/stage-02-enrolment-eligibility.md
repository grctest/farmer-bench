# Stage 2 — Enrolment and eligibility (`organic`)

**Verdict: Fully functional (source-verified).** Enrolment is state-gated, charges the published fee once, and refuses an in-year certified claim.

## Evidence matrix

| Claim | Source symbol | Class | Result |
|---|---|---|---|
| Tool exposed | `registry/certification.ts#apply_certification:46-207` | source-verified | domain `certification`, `M/A/E`, aliases certification/certificationId/certification_id/program |
| Duplicate guard | `certification.ts:85-99` | source-verified | `ALREADY_ENROLLED` |
| Acres gate | `certification.ts:100-115` | source-verified | `0 < acres ≤ totalAcres` else `VALIDATION_ERROR` |
| In-year claim refused | `certification.ts:122-142` | source-verified | `CONFIRM_REQUIRED` with `unreachableThisRun`, `daysRemaining`, fee; `confirm:true` enrolls as `applying`, never in-year certified |
| Practice gate | `certifications.ts#certificationPracticeReady:312-379`, `certification.ts:143-150` | source-verified | eligible crop acres required; `FIELD_PRACTICE_INELIGIBLE` |
| Fee posted once | `certification.ts:151-190`, `#createCertificationApplication:697-734` | source-verified | `3,000¢×acres`, `marketing` debit/`cash` credit, cash from ledger |
| Rejection atomic | same | source-verified | every guard precedes `postLedgerEntry` |

## Complete trace

`invokeTool` → `apply_certification.invoke` → definition lookup → duplicate/acres/unreachable/practice/funds guards → `createCertificationApplication` (precomputes `certifiedAt = start + 3×365`) → ledger → persisted application. No runtime probe; fee arithmetic is source-derived.
