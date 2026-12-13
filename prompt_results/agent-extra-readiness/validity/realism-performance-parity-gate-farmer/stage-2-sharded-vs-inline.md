# Stage 2 - Sharded versus inline

Question: do the `workers: 0` fallback and `workers: 1` sorted-merge path produce bit-identical state?

## What works

`nightCloseSync` (`src/farmbench/engine/spatial/parallel/pool.ts:47-58`) returns the single-threaded reference with `workers: 0, fallback: true`; `nightCloseShardedInline` (`pool.ts:66-104`) plans grid/herd shards, sums each, and recombines through `recombineNightClose` (`pool.ts:107-123`) with a key-sorted merge (`shards.ts:125-131`). `verifyNightCloseParity` (`pool.ts:134-145`) compares checksums. `runPerformanceProfile` measures parity for shard counts `[1, 2, 4, 8]` using `Object.is` on the float values (`src/farmbench/validity/performance.ts:209-210`, `:433-460`). The unit fixture checks 0/1/2/4/8 workers (`tests/unit/parallel-determinism.test.ts:51-66`).

## What is broken

**Shard planning ignores `layers`.** `planGridShards(fieldId, cells, workers)` splits `raster.length` contiguously with no knowledge of the per-cell layer stride (`src/farmbench/engine/spatial/parallel/shards.ts:48-73`). `gridShardSum` interprets its range as `for (cellIndex = start; cellIndex < end; cellIndex += layers)` and reads `raster[cellIndex], +1, +2` (`kernels.ts:32-43`). When a shard boundary is not a multiple of `layers`, the shard starts mid-cell: it re-reads cells already counted by the previous shard and reads past its own `end`. The reference sums only whole layer groups from index 0 (`kernels.ts:60-76`). Example shape: a raster of 30 floats (10 cells × 3 layers) with 4 shards gives boundaries 8/16/23, none divisible by 3.

Both parity harnesses miss it: the profile input fixes `layers: 1` (`performance.ts:374-392`), and the unit fixture (8,192 cells × 3 layers, shard counts 1/2/4/8) happens to divide evenly (24,576 / 8 = 3,072, divisible by 3) (`tests/unit/parallel-determinism.test.ts:20-23`, `:51-66`).

## Fix

Pass `layers` into `planGridShards` and round each boundary down to a layer multiple (last shard takes the remainder), or have `gridShardSum` align `start`/`end` to layer boundaries and deduplicate ownership. Add an odd-shaped parity case (non-divisible cells, layers > 1, shard count > 1).

Runtime: not re-probed.
