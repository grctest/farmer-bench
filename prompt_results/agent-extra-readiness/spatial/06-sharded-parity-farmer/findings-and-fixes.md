# Findings and fixes

Ranked. The core harness is real; the defects are in what it exercises and in the live
notice's use of the kernel.

## SP-01 (High) — Live parity notice passes the wrong raster shape to the kernel

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/spatial/grid-tick.ts#shardParityNoticeForEntry`
  (`:1010-1027`); kernel `src/farmbench/engine/spatial/parallel/kernels.ts#gridShardSum`
  (`:32-43`).
- Why: the notice builds `rasters = LAYER_NAMES.map((n) => entry.field.layers[n])` — 18
  arrays, each of length `cells` (one value per cell) — but sets `layers: 18`. `gridShardSum`
  strides by `layers` and reads `raster[i]`, `raster[i+1]`, `raster[i+2]` treating three
  consecutive **cells** as the three layers of one cell. So it samples only every 18th cell
  and blends neighbours. `planGridShards(fieldId, raster.length, shardCount)` then splits on
  cell counts that are generally not multiples of 18, so the sharded grouping differs from
  the reference grouping and the two sums can differ for reasons unrelated to parallelism.
  The notice therefore cannot prove parity and can report a false divergence.
- Fix: build the parity input the way the kernels expect. Either interleave the layers into
  one `Float32Array` of length `cells * layers`, or compare one layer at a time with
  `layers: 1` and a per-layer key. Also align shard boundaries to the layer stride in
  `planGridShards` (plan over `cells`, not element count) so a shard never starts mid-cell.
- Regression scenario:
  - Positive: for a 2-layer interleaved raster, reference and sharded values are exactly
    equal at 1, 2 and 4 shards.
  - Negative: the current per-layer/`layers:18` call is shown to ignore 17 of every 18 cells
    (a changed value in an unvisited cell does not change the sum), proving it is not a
    Night-close parity measure.

## SP-02 (Medium) — Parity is proven only on a one-layer input and a scalar digest

- Evidence class: source-verified.
- File/symbol: `src/farmbench/validity/performance.ts#syntheticNightCloseInput` (`:374`),
  `#runPerformanceProfile` parity block (`:432-456`),
  `src/farmbench/engine/spatial/parallel/kernels.ts#hashF32` (`:82`).
- Why: the synthetic input is `layers: 1`, one raster, so the layer-strided sharding path used
  by the live 18-layer grid is never compared. `hashF32` is applied to the single final
  scalar, so a mismatch identifies no cell/shard. Float addition is non-associative and the
  reference and sharded paths group terms differently, so `Object.is` on the total is an
  input-dependent check rather than a proof.
- Fix: add a multi-layer interleaved case (e.g. `layers: 18`, several fields) to
  `syntheticNightCloseInput` and to `NIGHT_CLOSE_PARITY_SHARD_COUNTS`; hash per-shard partial
  vectors and the per-field raster digest, not only the reduced total. Keep `Object.is` as
  the final gate but report the first differing shard key.
- Regression scenario:
  - Positive: an 18-layer input passes at 1, 2, 4, 8 shards with matching per-shard digests.
  - Negative: perturbing one cell in one shard changes that shard's digest and the failure
    names the shard, while the current test would still pass or report only a scalar delta.

## SP-03 (Low) — `verifyNightCloseParity` is a published helper with no live caller

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/spatial/parallel/pool.ts#verifyNightCloseParity`
  (`:134`).
- Why: `rg verifyNightCloseParity src` returns only its definition; the profile duplicates
  its logic inline and the sharded helper defaults to a single shard.
- Fix: have the profile call it (extended to accept a shard count and return digests), or
  delete it and update `lat.md/spatial-internals.md:31`.
- Regression scenario:
  - Positive: the profile's parity entries equal `verifyNightCloseParity` output for the
    same input.
  - Negative: a deliberately broken shard count fails both.
