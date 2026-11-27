# 4 — Single shard

The named harness only ever compares 0 workers against a hard-coded single shard; multi-worker parity is untested there.

- `[SOURCE]` `src/farmbench/engine/spatial/parallel/pool.ts:67,79` pass literal `1` to both shard planners. `nightCloseShardedInline.length === 1` (only the input object), so no caller can request more shards `[PROBE]`.
- `[SOURCE]` `src/farmbench/engine/spatial/parallel/shards.ts:32-41` (`shardCount`) and `:48-106` (`planGridShards`/`planHerdShards`) **do** support arbitrary positive worker counts, and `scripts/bench/parallel-workers.ts:41-42,222-223` selects sync for 0, inline for 1, and its own partial fan-out otherwise. That path is bench-only (`scripts/bench/parallel-bench.ts:221-255`).
- `[PROBE]` `bun scripts/bench/parallel-bench.ts --seed 1 --ticks 2 --workers 0,1,2,4 --json /tmp/opencode/probe-b21/bench.json` printed `determinism 0/1/2/4/8 identical: true (hash a5888f60, value 0.846968)`; p50 timings 0.309 / 0.693 / 66.050 / 58.403 ms. `[SOURCE]` Its verdict is `hashF32(Float32Array.from([checksumScalar(value)]))` equality (`parallel-bench.ts:248-255`) — a 6-decimal digest, not a bit comparison of raw values.
- `[SOURCE]` `runPerformanceProfile` calls only `nightCloseSync` and `nightCloseShardedInline` (`performance.ts:368-369,378`); it never calls `nightCloseParallel` or worker counts 2/4/8.

**Works:** the shard planner is general and the bench detects divergence across worker counts. **Broken for an agent:** the published/perf path cannot exercise or report it. **Fix:** give `nightCloseShardedInline` an optional `shardCount`, iterate `1,2,4,8` in `runPerformanceProfile`, and compare raw bits (`Object.is`) there and in `parallel-bench.ts:248`.
