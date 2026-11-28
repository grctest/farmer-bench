# Stage 5 — Live path versus advisory (`organic`)

**Verdict: Fully functional (source-verified).** Certification helpers are live and consequential, not notice-only.

## Evidence matrix

| Claim | Source symbol | Class | Result |
|---|---|---|---|
| `recordCertificationPractice` | `certification.ts:294-326` | source-verified | live handler, mutates persisted records |
| `certificationAuditFires` | `certifications.ts:477-496` | source-verified | seeded draw, used by night audit and sale audit (`:630`,`:985`) |
| `suspendCertification` | `certifications.ts:775-797`; called `:660`,`:996` | source-verified | sets status/fine/lastAuditPassed |
| `certificationRecordsComplete` | `certifications.ts:443-474` | source-verified | gates premium (`:960`), not just a notice |
| Night caller | `finance/lending-night.ts:132` → `auditCertificationsNight` | source-verified | seeded per-day marker, suspension + fine settlement (`:510-574`) |

## Complete trace

Night → `auditCertificationsNight` → `certificationAuditFires` → `suspendCertification` → `settleCertificationFraudFines` → violation + fine. Sale → same audit + premium zeroing. `fsaEligibility`/`crpEnrollmentEffects` are program-domain and out of scope. No runtime probe.
