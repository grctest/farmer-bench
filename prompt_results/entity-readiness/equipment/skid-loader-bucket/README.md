# Skid loader bucket — entity audit

Entity: `skid_loader_bucket` (Skid loader bucket, 1.8 m, 150000¢ new,
75000¢ used, 4000¢/month lease). Seed 42, current ruleset, "standard
diversified farm", 365 days. Runtime **not re-probed**.

## Overall verdict

**Partially functional -> Partially functional** (unchanged after re-verification).

### Enhancement pass

Re-verified against current source: 2 confirmed / 0 corrected / 0 invalidated / 0 new, plus 2 findings kept as needs-runtime (SLB-03 friction magnitude, SLB-04 economics). No verdict change. Runtime not re-probed.

- Technical support: the attachment is a distinct catalog machine with
  `construct`, a loader suitability row (`dig/lift/carry`), a 0.5 h / 8 kph
  switch, and the shared idempotent construct completion. Acquisition,
  used mint (58/2000 h), wear, repair, sale and NAV are wired.
- Economic result: **not verifiable**. Construction value is not calibrated
  and no seed was run.

## Findings

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 0 |
| Medium | 3 |
| Low | 1 |

See [findings-and-fixes.md](./findings-and-fixes.md).

## Documents

- [stages-01-02-identity-acquisition.md](./stages-01-02-identity-acquisition.md)
- [stages-03-04-configuration-construction.md](./stages-03-04-configuration-construction.md)
- [stages-05-07-wear-service-observation.md](./stages-05-07-wear-service-observation.md)
- [stages-08-10-resale-failure-repeatability.md](./stages-08-10-resale-failure-repeatability.md)
- [verification.md](./verification.md)
