# Realism performance parity gate audit

Lens: enabling realism must stay inside published performance budgets without
changing `standard` run hashes.

## Documents

| Stage | Document |
|---|---|
| 1 Ruleset parity | [01-ruleset-parity.md](01-ruleset-parity.md) |
| 2 Sharded versus inline | [02-sharded-versus-inline.md](02-sharded-versus-inline.md) |
| 3 Budget coverage | [03-budget-coverage.md](03-budget-coverage.md) |
| 4 Regression detection | [04-regression-detection.md](04-regression-detection.md) |
| 5 Evidence | [05-evidence.md](05-evidence.md) |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) |

## Verdict

Parity is real where it runs: `checkRulesetParity` compares NAV and hashes of
a realism run projected to standard against a genuine standard-path run, and
the grid night-close shard parity is bit-identical at 1/2/4/8 shards and feeds
the release profile comparison. But ruleset parity runs only in `--self-check`
(not a release command), the standalone `verifyNightCloseParity` helper has no
caller, and the non-strict baseline comparison skips unlabelled samples.

## Sources read

`lat.md/validity.md#Calibration and performance`, `#Performance profile
evidence`, `lat.md/engine-support.md#Zones and spatial readers`,
`lat.md/runner-internals.md#Concurrency and commit helpers`; code:
`src/farmbench/validity/performance.ts`,
`src/farmbench/engine/spatial/parallel/pool.ts`,
`src/farmbench/engine/spatial/parallel/kernels.ts`,
`src/farmbench/engine/spatial/parallel/shards.ts`,
`scripts/validity-gates.ts`.
