# Stage 2 — Enrolment and eligibility (`organic_transitional`)

**Verdict: Fully functional (source-verified).** Enrolment charges once and certifies immediately by design.

## Evidence matrix

| Claim | Source symbol | Class | Result |
|---|---|---|---|
| Tool / aliases | `registry/certification.ts#apply_certification:46-207` | source-verified | domain `certification`, `M/A/E`, four certification-id aliases |
| Duplicate guard | `certification.ts:85-99` | source-verified | `ALREADY_ENROLLED` |
| Acres gate | `certification.ts:100-115` | source-verified | `VALIDATION_ERROR` outside `(0,totalAcres]` |
| Reachable in-year | `certification.ts:122-142`, `certifications.ts#createCertificationApplication:718-722` | source-verified | no `CONFIRM_REQUIRED`; `status:'certified'`, `certifiedAt = clock` |
| Practice gate | `certifications.ts#certificationPracticeReady:312-379` | source-verified | eligible crop acres required |
| Fee once | `certification.ts:151-190` | source-verified | `1,500¢×acres`; `marketing` debit/`cash` credit |

## Complete trace

`apply_certification` → guards → `createCertificationApplication` (0-year → certified) → ledger → persisted application with `recordCount:0`. No runtime probe; fee arithmetic source-derived.
