# Stage 6 - Audit failure

Fail an audit under `--seed 1`; is the certificate revoked and the premium removed on the next sale?

## Evidence matrix

| Item | Value | Source | Evidence |
|---|---|---|---|
| Audit loop | incomplete records + seeded audit -> suspend | `src/farmbench/engine/certifications.ts:1060-1086` | source-verified |
| Suspension | `status: 'suspended'`, `lastAuditPassed: false`, 365 days | `src/farmbench/engine/certifications.ts:856-878` | source-verified |
| Premium removal | `paidPct = fraudCaught ? 0 : premiumPct` | `src/farmbench/engine/certifications.ts:1087` | source-verified |
| Violation | `recordViolation(..., {kind: 'certification_fraud'})` | `src/farmbench/engine/certifications.ts:1082-1085` | source-verified |
| Next-sale exclusion | `activeCertifications` drops non-certified | `src/farmbench/engine/certifications.ts:206-215` | source-verified |

## Trace

A failed audit suspends the application and forces this sale's premium to zero, and subsequent
sales see the suspended status and get no premium. The seeded draw is deterministic from
seed + application id + clock.

## Verdict

Fully functional. The audit only fires for incomplete records (F23-3, informational).
