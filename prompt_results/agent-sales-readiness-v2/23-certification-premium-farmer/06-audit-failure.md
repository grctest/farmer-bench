# Stage 6 — Audit failure

**Question:** fail an audit under `--seed 1`; is the certificate revoked and the
premium removed on the next sale?

## What the source shows

- At sale time, `resolveCertificationSale` loops active claims, skips the ones
  with complete records, and for incomplete ones draws
  `#certificationAuditFires(seed, applicationId, definition, clock)` (probability
  from `audit_probability_pct`, 35% for transitional). A hit sets
  `fraudCaught`, calls `#suspendCertification`, and records a
  `certification_fraud` violation. `paidPct = fraudCaught ? 0 : premiumPct`, so
  the current sale pays nothing.
- Nightly, `#auditCertificationsNight` runs the same draw once per application
  per year (marker `certificationNightAuditKey`) and suspends on a hit, invoked
  from `src/farmbench/engine/finance/lending-night.ts`.
- Suspension is time-bounded (`suspendedUntilDay`/`YearIndex`), and
  `certificationStatus` keeps it until the clock passes it; `#reinstateCertification`
  is the paid in-season recovery path.

## Verdict

**Works.** A failed audit removes the premium for that sale and suspends the claim until expiry of the suspension or paid reinstatement. There is no permanent revocation, but the premium is fully removed while suspended.

## Evidence

Source-verified: `engine/certifications.ts#resolveCertificationSale`,
`#auditCertificationsNight`, `#suspendCertification`, `#reinstateCertification`;
`engine/finance/lending-night.ts`.
