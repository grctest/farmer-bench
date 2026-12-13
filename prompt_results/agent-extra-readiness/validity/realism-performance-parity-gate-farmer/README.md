# Realism-performance-parity-gate farmer - audit index

Lens: enabling realism must stay inside published performance budgets without changing `standard` run hashes - and a met budget must not come from dropping a constraint.

## Overall verdict

**Fail.** The sharded Night-close optimization is only equivalent to the single-threaded reference when shard boundaries happen to align with the per-cell layer stride. `planGridShards` splits by raw array length and never sees `layers` (`src/farmbench/engine/spatial/parallel/shards.ts:48-73`), while `gridShardSum` strides by `layers` from each shard's start (`kernels.ts:32-43`). The parity artifact that is supposed to prove equivalence uses `layers: 1` (`performance.ts:374-392`), and the unit fixture uses sizes divisible by its layer count, so both hide the bug. Secondarily, no labelled performance case exercises realism-enabled runs, and no gate compares `standard` versus realism hashes.

## Technical result

- 1 High, 2 Medium, 1 Low, 1 Info findings (see `findings-and-fixes.md`).
- Runtime: **not re-probed**. Source-only audit; no benchmark or dispatcher probe was run (batch rules).

## Documents

- `stage-1-ruleset-parity.md`, `stage-2-sharded-vs-inline.md`, `stage-3-budget-coverage.md`, `stage-4-regression-detection.md`, `stage-5-evidence.md`.
- `findings-and-fixes.md`.

## Design docs cited

`lat.md/validity.md#Calibration and performance`; `lat.md/validity.md#Performance profile evidence`; `lat.md/engine-support.md#Zones and spatial readers`; `lat.md/runner-internals.md#Concurrency and commit helpers`; root `README.md`.

## Source anchors

`src/farmbench/validity/performance.ts`, `src/farmbench/engine/spatial/parallel/pool.ts`, `src/farmbench/engine/spatial/parallel/kernels.ts`, `src/farmbench/engine/spatial/parallel/shards.ts`, `src/farmbench/engine/spatial/grid-tick.ts`, `src/farmbench/engine/run-config.ts`, `scripts/bench/parallel-workers.ts`.
