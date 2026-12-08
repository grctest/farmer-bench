# Verification

## What was verified

- `nightCloseSync` and `nightCloseShardedInline` are distinct code paths sharing
  `referenceNightClose`/sorted-merge recombination.
- `nightCloseShardedInline` accepts a caller shard count and is exercised at 1, 2, 4, 8.
- `runPerformanceProfile` records per-shard-count parity with `Object.is` and digests, and
  the parity result is consumed by the performance gate.
- Neither path touches `FarmState`.
- `verifyNightCloseParity` has no live caller.

## What was not verified

- No benchmark was executed: **runtime not re-probed** (brief forbids running the check
  chain and no probe was authorized).
- Whether the 18-layer parity notice currently reports "holds" or "diverges" was not
  observed; SP-01 is proven by source shape, not runtime.

## Queries used

- `rg "nightCloseSync|nightCloseShardedInline|verifyNightCloseParity|benchNightClose|referenceNightClose|hashF32" src`
- `rg "GRID_SHARD_PARITY_SHARD_COUNT|NIGHT_CLOSE_PARITY_SHARD_COUNTS" src/farmbench`
- `rg "grid_night_close|nightClose|sharded|sync|hashF32|runPerformanceProfile" src/farmbench/validity/performance.ts`

## Evidence summary

- source-verified: 3 findings + the positive path facts
- committed-artifact: 0
- runtime-probed: 0
- historical: 0

## Fixed setup

seed 42, ruleset `realism_v1`, "standard diversified farm", 365 days. The prompt's
`--seed 1` shorthand was not run.

## Enhancement pass

Re-verified against current source (read/grep only; no bash, no bun test, no harness, no lat
CLI, no dispatcher probe):

- SP-01: `grid-tick.ts:1015-1021` still passes 18 per-layer rasters of length `cells` with
  `layers: 18` and `cellsPerField: grid.cells`; `kernels.ts:32-43` still strides by `layers`
  and reads `i`, `i+1`, `i+2`. `LAYER_NAMES` has 18 entries (`layers.ts:40-59`).
  `GRID_SHARD_PARITY_SHARD_COUNT` is still 4 (`grid-tick.ts:159`). Confirmed.
- SP-02: `performance.ts:374-393` still returns one 1,024-value raster with `layers: 1`;
  `:432-456` still hashes only the reduced scalar via `kernels.ts:82-93`. Confirmed.
- SP-03: `rg verifyNightCloseParity` still finds only the definition (`pool.ts:134`); no
  caller in `src/` or `scripts/`. Confirmed.
- Positive path facts re-checked: `nightCloseShardedInline` takes `shardCount`
  (`pool.ts:69-72`), the profile exercises `[1,2,4,8]` (`performance.ts:210`, `:435-456`),
  the gate consumes `pass` (`performance.ts:629-637`), and `comparePerformanceProfile`
  fails on any parity mismatch. Neither close receives `FarmState`.
- `benchNightClose` named by the prompt no longer exists (`rg benchNightClose` -> no
  matches); the current bench surface is `scripts/bench/parallel-bench.ts` and
  `scripts/bench/parallel-workers.ts`. Recorded as a stale prompt reference, not a report
  finding.
- New: NEW-01 (aggregate parity entry uses `shardCount: 0`), NEW-02 (notice recomputes
  before de-duplication). Both source-verified.

Could not re-verify: whether the current 18-layer notice reports "holds" or "diverges" at
runtime, and whether the 1-layer profile passes at 2/4/8 shards - **runtime not re-probed**
(no dispatcher probe authorized). Source arithmetic only: with `layers: 18` the stride is
anchored at each shard's `start`, so sharded and reference visit different cell indices
unless every shard boundary is a multiple of 18.

Queries used in this pass: `rg "verifyNightCloseParity|nightCloseSync|nightCloseShardedInline|NIGHT_CLOSE_PARITY_SHARD_COUNTS|syntheticNightCloseInput" src`,
`rg "verifyNightCloseParity|nightCloseSync|nightCloseShardedInline|benchNightClose" scripts`,
`rg "shardParityNoticeForEntry|GRID_SHARD_PARITY_SHARD_COUNT" src`,
`rg "benchNightClose" --include *.ts`, plus reads of `pool.ts`, `kernels.ts`, `shards.ts`,
`grid-tick.ts:145-174,990-1049,1100-1139`, `performance.ts:190-229,360-489,610-698`,
`layers.ts:25-64`, and `lat.md/{spatial-realism,spatial-internals,validity}.md`.

Evidence-class summary for this pass: source-verified 5 findings (3 confirmed + 2 new);
committed-artifact 0; runtime-probed 0; historical 0. No stage document was edited: every
stage verdict and citation re-checked still matched the source.
