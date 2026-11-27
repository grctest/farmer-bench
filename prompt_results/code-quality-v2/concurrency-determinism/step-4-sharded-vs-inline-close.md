# Step 4 — Sharded vs inline close

**Source-verified**:

- `src/farmbench/engine/spatial/parallel/pool.ts#nightCloseSync` calls `referenceNightClose` and returns `{ workers: 0, fallback: true }` (lines 41-52).
- `#nightCloseShardedInline` plans 1-worker grid/herd shards, sums per shard via `gridShardSum` / `herdShardSum`, and merges via `#recombineNightClose` → `mergeScalarPartials` (sorted-key order), returning `{ workers: 1, fallback: false }` (lines 60-94).
- `src/farmbench/engine/spatial/parallel/kernels.ts#referenceNightClose` adds field rasters sequentially then herd sequentially; `#checksumScalar` rounds with `value.toFixed(6)` (lines 95-97).
- `tests/unit/parallel-determinism.test.ts:52-66` compares `checksumScalar(inline)` and `checksumScalar(parallelResult.value)` at 1/2/4/8 workers against the sync reference — never raw values.

**Runtime-probed** (fixed seed `h-seed`, 2 × 8,192-cell × 3-layer rasters, 256-head herd):

```
workers=1 raw equal: true   6dp equal: true
workers=2 raw equal: false  delta: -2.220446049250313e-16   6dp equal: true
workers=4 raw equal: false  delta: -8.881784197001252e-16   6dp equal: true
workers=8 raw equal: false  delta: -8.881784197001252e-16   6dp equal: true
```

## Interpretation

- The `--workers=0` vs inline `workers=1` pair **is** raw bit-identical (probe confirms), which is what `kernels.ts#referenceNightClose` and `lat.md/validity.md#Performance profile evidence` claim.
- At 2/4/8 workers, floating-point partial-sum order changes the last bits. The published parity contract is 6-dp checksum equality (`lat.md/testing.md#Determinism and parallelism` explicitly says checksums are used "where rounding is legitimate"), so this is **not** a determinism failure under the documented contract. It **is** a drift risk if any consumer hashes the raw scalar; no such consumer was found in source.

## Grid/rollup state restoration

`session-snapshot.ts#restoreSessionMutable` restores the deep-cloned grid store and clears `gridWorld.rollupCache.entries` (lines 141-147), so a rolled-back session cannot serve a rollup computed on the pre-rollback raster. `sessionSpatialTelemetry` checksum sorts keys. No inconsistency found.

## Proposed change (documentation-only)

State explicitly in `lat.md/spatial-internals.md#Parallel determinism and caching` and `lat.md/testing.md#Determinism and parallelism` that raw float equality holds only for 0 vs 1 workers, while ≥2 workers are held to 6-dp checksum parity. Optionally add a raw-equality test for the 0/1 pair so the "bit-identical" wording has a dedicated assertion.
