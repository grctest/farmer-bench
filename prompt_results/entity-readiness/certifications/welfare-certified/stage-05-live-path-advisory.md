# Stage 5 — Live path versus advisory (`welfare_certified`)

**Verdict: Partially functional.** Certification audit/suspension are live; the welfare-reputation bridge is dead.

## Evidence matrix

| Claim | Source symbol | Class | Result |
|---|---|---|---|
| `certificationAuditFires` | `certifications.ts:477-496`, used `:630`,`:985` | source-verified | 20% seeded draw |
| `suspendCertification` | `certifications.ts:775-797`, called `:660`,`:996` | source-verified | live state mutation + fine |
| `certificationRecordsComplete` | `certifications.ts:443-474` | source-verified | gates premium |
| Night caller | `finance/lending-night.ts:132` | source-verified | `auditCertificationsNight` |
| `recordWelfareReputation` | `reputation.ts:325-336` | source-verified | no callers (CER-10) |

## Complete trace

Night/sale → seeded draw → suspension → fine → premium zeroing. The welfare→processor-standing change advertised in the prompt is not wired; `farmWelfare` affects eligibility and a welfare-adjusted base in `markets.ts`, but the named helper is dead. `fsaEligibility`/`crpEnrollmentEffects` out of scope.
