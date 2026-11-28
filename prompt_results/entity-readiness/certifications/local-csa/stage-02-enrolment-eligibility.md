# Stage 2 — Enrolment and eligibility (`local_csa`)

**Verdict: Fully functional (source-verified).**

## Evidence matrix

| Claim | Source symbol | Class | Result |
|---|---|---|---|
| Tool / aliases | `registry/certification.ts#apply_certification:46-207` | source-verified | domain `certification`, `M/A/E` |
| Duplicate / acres | `certification.ts:85-115` | source-verified | guards, no fee on rejection |
| Reachable in-year | `certification.ts:122-142`, `certifications.ts:718-722` | source-verified | status `certified`, `certifiedAt = clock` |
| Crop gate | `certifications.ts#certificationPracticeReady:312-379` | source-verified | eligible crop acres required |
| Fee once | `certification.ts:151-190` | source-verified | `800¢×acres`; balanced ledger entry |

## Complete trace

`apply_certification` → guards → `createCertificationApplication` → ledger → persisted certified application. No runtime probe.
