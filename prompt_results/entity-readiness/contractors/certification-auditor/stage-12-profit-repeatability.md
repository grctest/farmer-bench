# Stage 12 - Profit and repeatability

Verdict: **Not established.** No fixed-seed measurement was performed.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Cost is the per-acre fee at enrollment plus possible reinstatement/fine | `createCertificationApplication:800-805`; `certificationReinstatementFeeCents`; `INSPECTION_FINE_CENTS.certification_fraud` | source-verified |
| Benefit is the premium percentage on eligible sales, prorated by acres/units | `certificationPremiumPct:269-273` | source-verified |
| Audit risk is seeded and program-specific | `auditProbabilityPct`; `certificationAuditFires` | source-verified |
| A second season carries transition memory | `startedAt`/`certifiedAt` persist on the application | source-verified |
| Multi-year programs cannot pay inside one 365-day run | `certificationUnreachableThisRun` | source-verified |

## What would be needed

A fixed-seed run for at least one zero/one-year program and one multi-year program, recording fee, premium on actual sales, audit outcome, fine and NAV. No run was performed.

## Notes

- Source arithmetic suggests a zero-transition program can repay its fee with a few thousand dollars of eligible sales at the listed premiums, but that is an arithmetic sketch, not an economic result.
- Technical support and economic viability are reported separately.
