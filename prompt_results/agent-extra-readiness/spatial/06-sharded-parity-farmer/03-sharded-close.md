# 3 — Sharded close

`nightCloseShardedInline` is bit-identical to the reference on the tested input, but it is an independent implementation rather than a call into the reference.

- `[SOURCE]` `src/farmbench/engine/spatial/parallel/pool.ts:60-94`: plans grid shards with `planGridShards(fieldId, raster.length, 1)` (`:67`) and herd shards with `planHerdShards(herdId, herd.length, 1)` (`:79`), accumulates `gridShardSum`/`herdShardSum`, then calls `recombineNightClose` (`:90`). Result: `{workers:1, fallback:false}`.
- `[SOURCE]` `src/farmbench/engine/spatial/parallel/kernels.ts:60-76` is **not** called by this path; repo-wide grep finds `referenceNightClose` only at `pool.ts:43` (plus the bench import chain). The "single authority" wording in `lat.md/spatial-internals.md#Shards and reference close:27` is therefore true of the reference path only.
- `[SOURCE]` `recombineNightClose` (`pool.ts:97-115`) uses `mergeScalarPartials` (`shards.ts:125-131`), which sorts by zero-padded key via `sortByKey` (`shards.ts:109-119`). Grid and herd partials are merged separately, then divided identically to the reference.
- `[PROBE]` Same synthetic input as stage 2: `sharded.value = 0.8499602575533354`, `Object.is(sharded.value, sync.value)` true, `checksumScalar` `0.84996`; function arity 1; input arrays unchanged.

**Works:** exact agreement on the tested ramp and a deterministic sorted merge. **Broken for an agent:** the equality is internal to the harness (stage 8), and the sharded path has no way to accept a worker count > 1 (stage 4). **Fix:** make the sharded path take a validated `shardCount` argument and publish `Object.is` equality plus both digests.
