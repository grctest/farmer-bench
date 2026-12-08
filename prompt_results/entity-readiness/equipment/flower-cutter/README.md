# Flower cutter — entity audit

Entity: `flower_cutter` ("Flower cutting bar and bunching wagon"). Seed 42,
current ruleset, "standard diversified farm", 365 days. Runtime **not
re-probed**.

## Overall verdict

**Partially functional.** (Enhancement pass: unchanged; original verdict
Partially functional -> enhanced verdict Partially functional.)

- Technical support: the catalog entry exists with exact scope
  `[cut_flowers, sunflower_flowers]`, `cut_flowers` is a schedulable
  work-order operation with the `flower_cutter` specialty, hand-cut crew
  labour is defined, the no-combine fallback rule is enforced, and the shared
  machinery/repair/resale/NAV paths apply.
- Economic result: **not verifiable**. Provenance is estimate/low and no seed
  was run.

## Findings

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 2 |
| Medium | 1 |
| Low | 3 |

Original counts were High 0 / Medium 1 / Low 3; the enhancement pass adds two
High findings (NEW-01, NEW-02).

Enhancement pass: 4 confirmed / 0 corrected / 0 invalidated / 2 new.

See [findings-and-fixes.md](./findings-and-fixes.md).

## Documents

- [stages-01-03-identity-acquisition-scope.md](./stages-01-03-identity-acquisition-scope.md)
- [stages-04-06-crew-conditions-calibration.md](./stages-04-06-crew-conditions-calibration.md)
- [stages-07-10-operation-wear-repair-layup.md](./stages-07-10-operation-wear-repair-layup.md)
- [stages-11-12-crop-enterprise-resale.md](./stages-11-12-crop-enterprise-resale.md)
- [stages-13-14-failure-repeatability.md](./stages-13-14-failure-repeatability.md)
- [verification.md](./verification.md)
