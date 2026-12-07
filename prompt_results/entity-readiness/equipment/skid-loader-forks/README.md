# Skid loader pallet forks — entity audit

Entity: `skid_loader_forks` (Skid loader pallet forks, 1.2 m, 165000¢ new,
82500¢ used, 4400¢/month lease). Seed 42, current ruleset, "standard
diversified farm", 365 days. Runtime **not re-probed**.

## Overall verdict

**Partially functional.**

- Technical support: distinct T1 `construct` loader row with a `lift/carry`
  suitability, 0.5 h / 8 kph switch and the shared idempotent construct
  completion; acquisition, used mint (58/2000 h), wear, repair, sale and NAV
  are wired.
- Economic result: **not verifiable**. Construction value is uncalibrated and
  no seed was run.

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
