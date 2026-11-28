# Stage 5 — Live path versus advisory (`grass_fed`)

**Verdict: Fully functional (source-verified).**

## Evidence matrix

| Claim | Source symbol | Class | Result |
|---|---|---|---|
| `certificationAuditFires` | `certifications.ts:477-496`, used `:630`,`:985` | source-verified | 20% seeded draw |
| `suspendCertification` | `certifications.ts:775-797`, called `:660`,`:996` | source-verified | live mutation + fine |
| `certificationRecordsComplete` | `certifications.ts:443-474` | source-verified | gates premium |
| Night caller | `finance/lending-night.ts:132` | source-verified | `auditCertificationsNight` |

## Complete trace

Night/sale → seeded draw → suspension → fine → premium zeroing. `fsaEligibility`/`crpEnrollmentEffects` out of scope. No runtime probe.
