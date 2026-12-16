# Stage 4 — Single shard

Question: is the shard count caller-selected (`input.shardCount ?? 1`), so a single-shard call would leave a multi-worker parity claim untested?

## What works

- **source-verified** `shardCount = input.shardCount ?? 1` (`pool.ts:61`), validated as a positive safe integer; `planGridShards(fieldId, cells, shardCount)` splits the raster.
- **source-verified** the harness explicitly sweeps 1, 2, 4 and 8 shards rather than relying on the default (`performance.ts:217,550-575`), and the summary's `workers` is the caller-selected count.
- **source-verified** the grid-tick notice uses a fixed 4 shards (`GRID_SHARD_PARITY_SHARD_COUNT`, grid-tick.ts:131,1468).

## Gaps

- A caller that omits `shardCount` gets `workers: 1` and `fallback: false` - a sharded path with one shard - so it is easy to believe multi-worker parity was tested when it was not. The `workers` field is the only clue.
- There is no threaded worker pool in the runtime path; `nightCloseShardedInline` is "workers=1 semantics with no threads" (`lat.md/spatial-realism.md#Parallel determinism and caching`), so "workers" counts logical shards, not OS threads.

## Fix

- Require `shardCount` explicitly (no silent default), and label the field `shardCount` rather than `workers`.
