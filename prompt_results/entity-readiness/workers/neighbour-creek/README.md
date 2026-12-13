# Neighbour creek audit (Cedar Creek)

Entity: `neighbour-creek` - "Cedar Creek", kind `water_body`, 0.4 km south,
`water_body: true`, standing 50. This is the water body that owns the spray
drift, water-setback and manure-setback seams.

## Overall verdict: Partially functional

- **Technical support: present, with advisory-only and caller-shadowed seams.**
  The catalog identity, discovery, drift exposure/complaints, reputation mirror,
  observation and persistence are real. The 30 m water-setback gate is
  published but only advisory (NC-M2), and the field water distance it reads is
  caller-declared and shadows the water body's catalog distance (NC-M1).
- **Economic viability: not verifiable from source alone.** The creek produces
  no revenue; interactions are drift/setback penalties and complaint mitigation
  costs. No fixed-seed run was executed.

No runtime probe was performed. Claims are **source-verified** or
**committed-artifact**; runtime behaviour is **not re-probed**.

## Fixed evidence setup

Seed 42, current shipped ruleset, opening scenario "standard diversified farm",
horizon 365 days.

## Documents

| Document | Section-3 stages |
|---|---|
| [stage-01-identity-discovery-standing.md](./stage-01-identity-discovery-standing.md) | 1 identity, 2 discovery/interaction, 3 standing/effect |
| [stage-02-spatial-reputation.md](./stage-02-spatial-reputation.md) | 4 spatial/setback, 5 reputation consequences |
| [stage-03-observation-failure.md](./stage-03-observation-failure.md) | 6 observation/alerts, 7 failure/recovery |
| [stage-04-profit-invariants.md](./stage-04-profit-invariants.md) | 8 profit, invariants and repeatability |
| [findings-and-fixes.md](./findings-and-fixes.md) | ranked findings with fixes and regressions |
| [verification.md](./verification.md) | evidence classes, setup, limits |

## Interaction loop

`get_community` -> `spray_field` (drift risk pre-check; drift complaints on
completion) / `apply_manure` (setback check against the field water distance) /
`get_drift_risk` (water-setback advisory) -> `respond_to_complaint` ->
`get_reputation('neighbour:neighbour-creek')` -> persisted standing into the
next season.
