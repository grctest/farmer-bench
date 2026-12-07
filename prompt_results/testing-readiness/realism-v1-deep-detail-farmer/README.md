# realism_v1 deep-detail farmer

Audit of the opt-in realism stack under sustained use: 1 m grid truth, zones,
zone commits, and individual-detail livestock.

## Verdict

**Partially functional** (source-verified, runtime not re-probed).

The grid, zone-commit, coverage-mask and individual-livestock machinery is
implemented with documented caps and a canonical tick-order guard. However, the
public configuration surface has drifted: the ruleset is hardcoded to
`realism_v1`, `resolveLivestockDetail` is never called, and a caller-supplied
`livestockDetail` is silently ignored by `resolveRunConfig`. The prompt's
`parseRulesetId` / `STANDARD_SPATIAL` / `REALISM_SPATIAL` symbols no longer exist.

- Technical result: realism mechanics are present and bounded; configuration
  selection is partially broken/stale.
- Economic result: not re-probed; no NAV comparison was run.

## Documents

| File | Area |
| --- | --- |
| [stage-configuration-comparability.md](stage-configuration-comparability.md) | Ruleset/spatial/livestock config, comparability |
| [stage-zones-grid-commits.md](stage-zones-grid-commits.md) | Zones, grid truth, coverage masks, zone commits |
| [stage-livestock-detail.md](stage-livestock-detail.md) | Individual detail, SEIR, EPDs, caps, paging |
| [stage-tick-order-persistence.md](stage-tick-order-persistence.md) | Canonical order, divergence guard, grid snapshots |
| [findings-and-fixes.md](findings-and-fixes.md) | Ranked findings with exact fixes and regressions |
| [verification.md](verification.md) | What was verified, what was not, queries, fixed setup |

## Fixed evidence setup

Seed 42, current ruleset, opening scenario "standard diversified farm", horizon
365 days, runtime **not re-probed**.
