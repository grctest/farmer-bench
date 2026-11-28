# Stage 5 — Live path versus advisory (`organic_transitional`)

**Verdict: Fully functional (source-verified).**

## Evidence matrix

| Claim | Source symbol | Class | Result |
|---|---|---|---|
| `recordCertificationPractice` | `certification.ts:294-326` | source-verified | live handler mutates records |
| `certificationAuditFires` | `certifications.ts:477-496`, used `:630`,`:985` | source-verified | 35% seeded draw |
| `suspendCertification` | `certifications.ts:775-797`, called `:660`,`:996` | source-verified | suspension + fine |
| `certificationRecordsComplete` | `certifications.ts:443-474` | source-verified | gates premium (`:960`) |
| Night caller | `finance/lending-night.ts:132` | source-verified | `auditCertificationsNight` runs nightly |

## Complete trace

Night/sale → seeded draw → suspension → fine/violation → premium zeroing. `fsaEligibility`/`crpEnrollmentEffects` out of scope. No runtime probe.
