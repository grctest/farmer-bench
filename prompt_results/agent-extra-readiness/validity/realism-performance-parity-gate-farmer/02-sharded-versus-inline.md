# 02 — Sharded versus inline

## Contract

- `lat.md/spatial-internals.md#Shards and reference close` says `planGridShards` and `planHerdShards` build deterministic shards, `referenceNightClose` is the single-threaded truth, and scalar partials merge in sorted-key order.
- `lat.md/validity.md#Performance profile evidence` says the grid case checks `nightCloseSync` (the `workers: 0` fallback) against `nightCloseShardedInline` at counts `1, 2, 4, 8`, requiring `Object.is` identity at every count.
- `lat.md/spatial-internals.md#Shards and reference close` also says these helpers are called only by the performance profile and `scripts/bench/*`; the live Night close is `applyGridTickToState` driving `closeDayCell`.

## Code path and live callers

- `src/farmbench/engine/spatial/parallel/pool.ts#nightCloseSync` (`pool.ts:39-47`) wraps `referenceNightClose` and returns `workers: 0, fallback: true`.
- `src/farmbench/engine/spatial/parallel/pool.ts#nightCloseShardedInline` (`pool.ts:53-87`) plans grid and herd shards, computes `gridShardSum` / `herdShardSum`, and recombines through `recombineNightClose` (`pool.ts:125-141`).
- `src/farmbench/engine/spatial/parallel/kernels.ts#gridShardSum` snaps each shard start up to the layer stride so references are counted once; `referenceNightClose` (`kernels.ts:59-76`) is the reference.
- Live caller chain: `src/farmbench/validity/performance.ts#runPerformanceProfile` (`performance.ts:517-561`), `scripts/bench/parallel-workers.ts`, `scripts/bench/parallel-bench.ts`, `scripts/bench/year-proof.ts`, and unit tests. `verifyNightCloseParity` (`pool.ts:152-173`) has **no live caller** in `engine/` or `scripts/`; the opt-in live notice in `src/farmbench/engine/spatial/grid-tick.ts#shardParityNoticeForEntry` (`grid-tick.ts:1524-1567`) is notice-only and only runs when `shardParityCheckEnabled` is true.
- The live tick path (`applyGridTickToState`, `grid-tick.ts:1577`) uses `closeDayCell` over dirty chunks; it does not call the `pool.ts` helpers.

## Seed-1 runtime probe

Command: `bun /tmp/probe-rppg.ts` (synthetic parity input matching `syntheticNightCloseInput`, plus a three-layer variant; shard counts 1, 2, 4, 8).

- Layers 1: `syncValue = shardedValue = 0.8499602575533354` with `Object.is === true` and matching digest `1c06dbaa` at every shard count.
- Layers 3: `syncValue = shardedValue = 0.8508621417758842` with `Object.is === true` and matching digest `ae028377` at every shard count.
- `nightCloseSync` reports `workers: 0, fallback: true`; `nightCloseShardedInline` reports `workers: 1/2/4/8, fallback: false`.
- `verifyNightCloseParity` agrees (`identical: true`, checksum `0.850862` at 6dp).

## What works

- The sorted-key merge and layer-stride snap make the scalar close result bit-identical across 1/2/4/8 and across one- and three-layer rasters in the probe.
- The sync fallback and inline path are both pure functions of the input; there is no wall-clock or RNG in either.
- The parity check is exercised by the performance profile and by `tests/unit/parallel-determinism.test.ts`.

## What is broken or missing

1. **Not the live path (High).** No production Night close calls `nightCloseShardedInline`; a regression in the actual 1 m grid tick (which uses `applyGridTickToState` / `closeDayCell`) is invisible to this parity check. The profile's parity proof therefore demonstrates equivalence of a helper, not of the simulation state.
2. **Scalar, not state, equality (Medium).** The probe confirms `Object.is` on a scalar checksum/digest. There is no `stateHash` before/after assertion comparing `workers: 0` and `workers: 1` runs; the prompt's "bit-identical state" contract is not tested.
3. **Opt-in notice only (Medium).** `shardParityNoticeForEntry` records `bitIdentical`/`checksumIdentical` in a notice and never fails, and only runs when the run config or option enables it. `verifyNightCloseParity` has no live caller.
4. **Profile times only the inline default (Low).** `runPerformanceProfile` times `nightCloseShardedInline(nightCloseInput)` without a `shardCount`, so the measured p95 is the single-shard inline path; the multi-shard equivalence runs are not timed.

## Fixes

- Add a state-hash parity test: run the same seed with `workers: 0` and `workers: 1` (and 2/4/8) and assert `stateHash` equality, not only the scalar checksum.
- Make `verifyNightCloseParity` or `shardParityNoticeForEntry` fail closed when the live grid path is parity-checked; do not downgrade a divergence to an advisory notice.
- In `runPerformanceProfile`, either record parity timings per shard count or explicitly label the `grid_night_close` sample as single-shard inline only.
- Wire the real live grid close into the parity gate (or retire the synthetic helper from the release-gate claim) so the parity verdict describes the production simulation.

## Status

- Evidence: `docs-verified`, `source-verified`, `runtime-probed` (synthetic layers 1 and 3, shard counts 1/2/4/8).
- Outcome: **partial pass** — scalar parity is real; the live state path is not covered.
