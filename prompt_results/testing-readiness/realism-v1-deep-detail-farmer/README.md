# realism_v1 deep-detail farmer - fresh audit

Source-only audit of the opt-in-style `realism_v1` stack under sustained agent use:
sub-field zones, 1 m grid truth, individual livestock detail, zone commits and grid
snapshots. Evidence class: `source-verified`. Runtime was **not re-probed** (no
test suite, dispatcher probe or model provider).

Grounding documents: `lat.md/architecture.md`, `lat.md/spatial-realism.md`,
`lat.md/spatial-internals.md`, `lat.md/scheduler.md`, `lat.md/livestock.md`,
`lat.md/nutrient-herd-detail.md`, `lat.md/state-model.md`, `lat.md/persistence.md`,
`lat.md/simulation.md`, `lat.md/tools.md`.

## Verdict

**Largely functional, with reachability gaps.** The tick order and its divergence
guard, zone-commit composition, coverage invariants, grid checksum/restore chain and
sentinel livestock caps are implemented and internally consistent. The main gaps are
that the per-head table is never pruned and can grow into the 5,000-row invariant, the
`livestockDetail` run option is silently ignored, and the prompt's ruleset/cell-size/
detail switches no longer exist on the CLI because there is only one mode.

## Severity counts

| Severity | Count |
| --- | --- |
| High | 0 |
| Medium | 2 |
| Low | 3 |
| Info | 2 |

## Documents

| File | Area |
| --- | --- |
| [stage-configuration-comparability.md](stage-configuration-comparability.md) | `parseRulesetId`-era surface, `SPATIAL_DEFAULTS`, `resolveLivestockDetail`, comparability |
| [stage-zones-grid-commits.md](stage-zones-grid-commits.md) | Zones, grid truth, coverage masks, zone commits |
| [stage-livestock-detail.md](stage-livestock-detail.md) | Individual/cohort detail, SEIR, EPDs, caps, invariants |
| [stage-tick-order-persistence.md](stage-tick-order-persistence.md) | Canonical order, divergence guard, grid snapshots and replay |
| [findings-and-fixes.md](findings-and-fixes.md) | Ranked findings with exact fixes and regressions |
| [verification.md](verification.md) | Verified / not verified, queries, setup |

## Fixed evidence setup

Seed 1, single shipped ruleset, `cellM: 1`, `livestock.detail: individual`,
365-day attempt. No live run; every claim traced to source.
