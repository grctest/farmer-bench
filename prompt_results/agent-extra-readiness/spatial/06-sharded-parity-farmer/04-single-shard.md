# Stage 4 — Single shard

The stale audit's "hard-coded one shard" seam is **resolved in source**: `nightCloseShardedInline` uses `input.shardCount` (`pool.ts:64,72,84,96`) instead of the old literal `1`. `[SOURCE]`

## What remains

- The default is still `1` and the only published parity call omits `shardCount` (`performance.ts#syntheticNightCloseInput:325-344` has no field; `:385` calls the sharded path with no count). `[SOURCE]`
- The published artifact therefore reports `workerCounts: {sync: 0, sharded: 1}` [RUNTIME] — accurate, but it means "single worker" parity, not multi-worker parity.
- `scripts/bench/parallel-workers.ts#nightCloseParallel:34-42` does fan out to threads for `workers >= 2` using `planGridShards(..., workers)` (`:50`), but that path is operator bench code, not the published parity artifact. `[SOURCE]`

## Works / broken / fix

Works: the helper is no longer structurally single-shard. Broken: any claim that the *nightly/perf parity result* validates multi-shard determinism is unsupported (F1). Fix: enumerate shard counts in `runPerformanceProfile`; if agent observability is in scope, add a read-only tool exposing the per-count verdicts.
