# Stage 3 — Sharded close

Question: is `nightCloseShardedInline` bit-identical to the reference on the same input, not merely within tolerance?

## What works

- **source-verified** `nightCloseShardedInline` (`pool.ts:58-96`) plans grid shards per field and herd shards, sums each shard, then recombines with `recombineNightClose` (`:99-117`), which merges grid and herd partials separately with `mergeScalarPartials` (sorted by zero-padded shard key) and applies the same division formula as the reference.
- **source-verified** the harness compares with `Object.is(syncClose.value, shardedClose.value)`
  (`validity/performance.ts:556`) for shard counts `[1,2,4,8]` (`NIGHT_CLOSE_PARITY_SHARD_COUNTS`, :217), and records `syncDigest`/`shardedDigest`, worker counts and `pass`.
- **source-verified** the parity summary sets `bitIdentical = parities.every(...)` and attaches it to the `grid_night_close` sample (`:565-585`).

## Gaps

- Bit-identity relies on floating-point addition order. The reference sums cells sequentially per raster; the sharded path sums per shard and then merges sorted by key. For one field and a single raster the orders coincide, but with multiple fields the sorted key order is lexicographic by field id, not raster array order, so `Object.is` could legitimately fail on a different input.
- The harness's synthetic input is a single field, one raster and one herd (`syntheticNightCloseInput`, :489-508), so the multi-field case is never compared.

## Fix

- Add a multi-field, multi-raster parity case (and, if it diverges, switch the reference to the same sorted-merge order or compare with an explicit tolerance and document it).
