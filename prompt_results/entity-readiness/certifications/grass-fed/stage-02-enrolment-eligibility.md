# Stage 2 — Enrolment and eligibility (`grass_fed`)

**Verdict: Partially functional.** Grazing practice, fee and duplicate guards are live; in-year certified claim refused.

## Evidence matrix

| Claim | Source symbol | Class | Result |
|---|---|---|---|
| Tool / aliases | `registry/certification.ts#apply_certification:46-207` | source-verified | domain `certification`, `M/A/E` |
| Duplicate / acres | `certification.ts:85-115` | source-verified | `ALREADY_ENROLLED`, `VALIDATION_ERROR` |
| Unreachable claim | `certification.ts:122-142` | source-verified | `CONFIRM_REQUIRED`; `confirm:true` still `applying` (CER-11) |
| Grazing gate | `certifications.ts#certificationPracticeReady:339-354` | source-verified | `FIELD_PRACTICE_INELIGIBLE` without grazing/forage |
| Fee once | `certification.ts:151-190` | source-verified | `1,200¢×acres`; balanced ledger entry |

## Complete trace

`apply_certification` → guards → `createCertificationApplication` (`certifiedAt = start+365`) → ledger → persisted `applying` application. No runtime probe.
