# Stage 2 — Reference close

## What works (source-verified)

- `src/farmbench/engine/spatial/parallel/pool.ts#nightCloseSync` (lines 39–50) is the
  single-threaded reference. Its caller chain for the published verdict is:
  `scripts/validity-gates.ts:284` (`runProfile`) →
  `src/farmbench/validity/performance.ts#runPerformanceProfile` (`:548`) →
  `nightCloseSync(nightCloseInput)`. It is also called by
  `scripts/bench/parallel-bench.ts:177,234,294`, `scripts/bench/year-proof.ts:131,160`,
  `scripts/bench/parallel-workers.ts:41,222` (workers 0), the runner notice
  `grid-tick.ts#shardParityNoticeForEntry:1530`, and the parity tests under `tests/unit/`.
- It returns `{ value, workers: 0, fallback: true }` and computes `value` by calling exactly one
  authority: `src/farmbench/engine/spatial/parallel/kernels.ts#referenceNightClose`
  (`pool.ts:41-46`). `referenceNightClose` (kernels.ts:62–78) sums each raster through
  `gridShardSum({ raster, layers, start: 0, end: raster.length })`, sums the herd through
  `herdShardSum`, then divides by `cellsPerField × fields` and adds `herdSum / max(1, herd.length)
  / 1000`.
- `gridShardSum` (kernels.ts:27–45) is pure: it strides by `layers` and applies the fixed weights
  `0.5 / 0.3 / 0.2` to three consecutive floats per cell. No RNG, no wall clock, no state write.
- On the synthetic input the reference value and its `hashF32` digest are captured once
  (`performance.ts:548-549`) and reused for every shard count in the sweep.

## What is broken or missing for an agent

- The reference is a *synthetic scalar fold*, not the live Night close. The live engine path is
  `src/farmbench/engine/spatial/grid-tick.ts#applyGridTickToState` → `closeDayCell`
  (`grid-tick.ts:1433`, imported at `:61`), documented in `lat.md/spatial-realism#Grid truth` and
  `lat.md/validity.md#Performance profile evidence`. An agent cannot call `nightCloseSync` through
  any tool; it exists only for the harness, the bench and the opt-in notice.
- The reference's digest is published only through the harness; the similarly-named
  `pool.ts#verifyNightCloseParity` (lines 164–175) uses `checksumScalar` (6 dp), a different
  comparison (see finding M1).

## How to fix

- Keep `referenceNightClose` as the single authority (it already is). If the benchmark wants the
  published verdict to cover the live close, add a harness case that drives
  `applyGridTickToState`/`closeDayCell` directly, or explicitly rename the verdict to
  "synthetic night-close reference parity" so agents do not equate it with engine Night settlement.

## Evidence

source-verified (`pool.ts#nightCloseSync` :39-50 → `kernels.ts#referenceNightClose` :62-78 →
`performance.ts:548-549`; live path `grid-tick.ts:1433`). Runtime not re-probed.
