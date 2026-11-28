# Stage 3 — Sharded close

`src/farmbench/engine/spatial/parallel/pool.ts#nightCloseShardedInline:61-99` now takes a caller-selected `shardCount` (default 1) and reports it in `NightCloseResult.workers`. `[SOURCE]`

## Behavior

- `const shardCount = input.shardCount ?? 1` with a positive-safe-integer guard (`:64-67`); grid shards via `planGridShards(fieldId, raster.length, shardCount)` (`:72`), herd shards via `planHerdShards(herdId, herd.length, shardCount)` (`:84`). `[SOURCE]`
- `recombineNightClose:102-119` is the shared sorted merge; it splits grid/herd partials, runs `mergeScalarPartials` on each, then divides identically to `referenceNightClose`. `[SOURCE]`
- `lat.md/spatial-internals.md#Shards and reference close:29` describes zero-padded shard keys and `sortByKey` as the deterministic choke point. `[SOURCE]`

## `--seed 1` probe [RUNTIME]

On the harness ramp (1,024 cells), `shardCount = 0,1,2,4,8` all returned `value === 0.8499602575533354` and equal `hashF32([value])` (`c0b0ac4e`). On a 32-cell ramp with values `(i%7)/7`, `shardCount = 2,4,8,16` each differed from the sync value by exactly `-1.1102230246251565e-16` while shard 1 matched. The divergence is a float accumulation-order effect of the sorted partial merge.

## Works / broken / fix

Works: shard count is no longer hard-coded and the default single shard agrees with the reference. Broken: unconditional bit-identical sharding is false on at least one legal input, and the harness never tries `shardCount > 1` (F1). Fix: compare `0/1/2/4/8` in `runPerformanceProfile` with raw `Object.is` — [findings-and-fixes.md](findings-and-fixes.md) F1.
