# Stage 4 - Worst time to engage and audit consequences

Verdict: **Functional.** Incomplete records withhold the premium and can suspend; a false claim is priced, not silently paid.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Incomplete records -> no sale premium | `resolveCertificationSale:1054-1069`, `:1100-1123` (withheld notice) | source-verified |
| Seeded audit can suspend an incomplete claim | `auditCertificationsNight:711-763`; `suspendCertification` | source-verified |
| Suspension zeroes the premium | `activeCertifications` skips non-certified (`:222-224`) | source-verified |
| False claim posts a fine and a violation | `settleCertificationFraudFines:605-669`; `recordViolation` in the audit | source-verified |
| Suspension lasts 365 days by default | `suspendCertification:868-891` (`suspensionDays = 365`) | source-verified |
| Reinstatement is possible in-season for a fee | `registry/compliance.ts:1036-1170`; `certificationReinstatementFeeCents:894-906` | source-verified |
| Claiming a premium before transition completes is impossible | `activeCertifications` requires `certified` status | source-verified |
| Duplicate records evade the audit | see CERT-01 | source-verified |

## Trace

Sale with incomplete records -> premium withheld -> audit draw -> suspension + fine + violation -> premium 0 -> `reinstate_certification` (fee) -> status restored -> records still needed.

## Notes

- The audit penalty is non-destructive to cash except for the posted fine; the suspension is a status change.
- CERT-01 is the significant loophole in this stage.
