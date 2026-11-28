# Stage 2 — Enrolment and eligibility (`welfare_certified`)

**Verdict: Partially functional.** Herd-welfare gating, fee and duplicate guards are live; an in-year certified claim is refused (the program cannot certify inside the horizon).

## Evidence matrix

| Claim | Source symbol | Class | Result |
|---|---|---|---|
| Tool / aliases | `registry/certification.ts#apply_certification:46-207` | source-verified | domain `certification`, `M/A/E` |
| Duplicate / acres guards | `certification.ts:85-115` | source-verified | `ALREADY_ENROLLED`, `VALIDATION_ERROR` |
| Unreachable claim | `certification.ts:122-142` | source-verified | `CONFIRM_REQUIRED`; `confirm:true` still yields `applying` (CER-09) |
| Herd-welfare gate | `certifications.ts#certificationPracticeReady:329-338` | source-verified | `FIELD_PRACTICE_INELIGIBLE` when no qualifying herd |
| Fee once | `certification.ts:151-190` | source-verified | `1,500¢×acres`; balanced ledger entry |

## Complete trace

`apply_certification` → guards → `createCertificationApplication` (`certifiedAt = start+365`) → ledger → persisted `applying` application. No runtime probe.
