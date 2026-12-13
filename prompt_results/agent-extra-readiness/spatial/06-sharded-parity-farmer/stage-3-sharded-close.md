# Stage 3 — Sharded close

Question: capture `nightCloseShardedInline` output on the same input; is it bit-identical, not merely within tolerance?

## Source evidence

`nightCloseShardedInline` (`src/farmbench/engine/spatial/parallel/pool.ts:66-103`):

1. `shardCount = input.shardCount ?? 1`, validated as a positive safe integer.
2. For each raster, `planGridShards(fieldId, raster.length, shardCount)` and `gridShardSum({ raster, layers, start, end })` per shard, keyed `fieldId:000000`.
3. `planHerdShards` + `herdShardSum` per herd shard, keyed `herdId:start`.
4. `recombineNightClose` merges the grid partials and the herd partials separately with `mergeScalarPartials` (sorted by key), then divides exactly like the reference.

The harness compares with `Object.is(syncClose.value, shardedClose.value)` (`validity/performance.ts:441`), not an epsilon, and also records `hashF32` digests of both values (`:434,448`). So the published check is bit-identical, not tolerance-based.

## What is broken

`gridShardSum` strides by `layers` from each shard's `startCell`:

```
for (let cellIndex = start; cellIndex < end; cellIndex += layers) { ... }
```

The reference strides the same way from 0 over the whole raster. If a shard boundary is not a multiple of `layers`, the shard covers a different residue class than the reference: some lane indices are skipped and others are counted in the wrong shard. `planGridShards` splits cells evenly (sizes differ by at most one), so misalignment is the norm unless `cells` is divisible by `shardCount × layers`.

The harness cannot catch this because its synthetic input has `layers: 1`. The live grid-parity notice uses `LAYER_NAMES.length` (18) layers (`grid-tick.ts:1090-1100`), where misalignment is likely and a divergence notice would be emitted even though the merge logic is fine.

## Assessment

Bit-identity holds for `layers: 1` (the tested case) and is mathematically unsafe for multi-layer inputs (the live-notice case). Not probed.

Runtime behavior: **not re-probed**.
