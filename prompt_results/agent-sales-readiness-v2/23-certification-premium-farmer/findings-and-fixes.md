# Findings and fixes

Severity: **High** = blocks or mints value; **Medium** = reachable but wrong or
unobservable; **Low** = provenance/evidence debt.

## F1 (Low) — Failed audits suspend but never permanently revoke

- **Where:** `src/farmbench/engine/certifications.ts#suspendCertification`,
  `#certificationStatus`, `#reinstateCertification`.
- **Observed:** a caught false claim pays zero for the sale and suspends the application until a bounded date; it then lapses automatically (or can be reinstated for a fee). The prompt's "certificate revoked" is thus a timed suspension, not revocation.
- **Fix:** none needed for correctness if the policy is intentional; document the suspension duration and the reinstatement price in the sale result. If revocation is intended, add a terminal `revoked` status.

## F2 (Low) — No committed certified-sale / failed-audit probe

- **Where:** `docs/reference/scripted-year-baseline.json` lens set.
- **Observed:** the premium and its removal are source-verified but no artifact records them.
- **Fix:** add a deterministic fixture with a transitional-organic application, complete vs. incomplete records, asserting the premium and a seeded audit suspension.

## Non-findings (checked, no defect)

- `apply_certification` is exposed and mutates persisted state with a real fee.
- `ORGANIC_TRANSITIONAL_DEFINITION` is a reachable one-season profile (zero transition years) honored by the clock-derived status and appended at the sale paths.
- `certificationPremiumPct` has four live settlement callers.
- `resolveCertificationSale` pays through public tools and requires complete records.
- A caught audit zeroes the premium and suspends across channels.
