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

Re-verified: src/farmbench/engine/spatial/grid-tick.ts#shardParityNoticeForEntry (:1010-1027)
still builds 18 per-layer rasters of length `cells` with `layers: LAYER_NAMES.length` and
`cellsPerField: entry.field.grid.cells`; src/farmbench/engine/spatial/parallel/kernels.ts#gridShardSum
(:32-43) still strides by `layers` and reads three consecutive elements (source-verified;
`LAYER_NAMES` has 18 entries at src/farmbench/engine/spatial/layers.ts:40-59).

Improved fix: the original fix is directionally right but incomplete. Also stop anchoring the
stride at each shard's start: because `gridShardSum` begins its `cellIndex += layers` walk at
`start`, two shards with different starts visit different cell indices than the reference
unless every boundary is a multiple of `layers`. Plan shards in whole cells and have the kernel
take a cell range (`startCell`/`endCell`) that it converts to element offsets internally. Pass
`cellsPerField` equal to the number of stride-`layers` cells the kernel actually visits (not
`grid.cells` when 18 per-layer rasters are supplied) so the reference's
`acc / (cellsPerField * fields)` normalization is meaningful; with the current shape it divides
an ~`cells/18`-term sum by `cells * 18`. Regression scenarios to add: positive - an 18-layer
interleaved input with shard boundaries deliberately not multiples of 18 still matches the
reference exactly; negative - moving one value in a cell that the current stride skips leaves
the current notice sum unchanged while the fixed version changes.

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

Re-verified: src/farmbench/validity/performance.ts#syntheticNightCloseInput (:374-393) still
returns one `Float32Array` of 1,024 values with `layers: 1`, and the parity block (:432-456)
still hashes only `[syncClose.value]`/`[shardedClose.value]` with kernels.ts#hashF32 (:82-93)
(source-verified). Fix assessment: valid as written; it also needs a per-shard partial vector
(keyed by `planGridShards`/`planHerdShards` keys) so a failure names the shard, which the
negative scenario already asks for.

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

Re-verified: src/farmbench/engine/spatial/parallel/pool.ts#verifyNightCloseParity (:134-145)
still has no caller: `rg verifyNightCloseParity` hits only pool.ts:134 in `src/` and nothing in
`scripts/` (source-verified). The helper also compares `checksumScalar` (6-decimal rounding,
kernels.ts:96-98) rather than the `Object.is` bit-identity the parity contract requires
(performance.ts:441), so it is weaker than the check it duplicates.

Improved fix: if the helper is kept, compare raw values with `Object.is` and return
`hashF32` digests per shard count (not a 6dp checksum), then have `runPerformanceProfile` call
it for each entry in `NIGHT_CLOSE_PARITY_SHARD_COUNTS`; otherwise delete it and update
lat.md/spatial-internals.md:31. Regression scenarios to add: positive - two values differing
by 1e-7 are reported non-identical; negative - a shard-count-dependent grouping difference is
reported with the offending shard count.

## New findings (enhancement pass)

### NEW-01 (Low) - Aggregate parity entry publishes `shardCount: 0` with shard-1 values

- Evidence class: source-verified.
- File/symbol: `src/farmbench/validity/performance.ts#runPerformanceProfile` aggregate
  (`:457-465`), consumed by `#comparePerformanceProfile` (`:629-637`) and
  `#comparePerformanceProfileStrict` (`:657-665`).
- Why: `parity` spreads `parities[0]` (shard count 1) and then overrides `shardCount: 0`,
  `bitIdentical` and `pass` with the all-counts aggregate. When any count fails, the gate
  emits the aggregate failure as "parity mismatch at 0 shard(s) (sync X vs sharded X, digests
  D/D)" - a count that was never exercised and whose sync/sharded values and digests are the
  passing shard-1 ones - in addition to the real per-count failure. A reader debugging a
  shard-4 regression sees a contradictory "0 shards" line first.
- Fix: keep the aggregate as a summary field but do not let the gate iterate it (gate over
  `sample.parities` only), or set the aggregate's `shardCount`/values/digests to the first
  failing entry. Keep `pass` as `every(bitIdentical)`.
- Regression scenario:
  - Positive: forcing a mismatch at shard count 4 produces exactly one failure naming 4
    shards and its two digests.
  - Negative: an all-identical profile produces no parity failures and the aggregate still
    reports `pass: true`.

### NEW-02 (Low) - Live parity notice recomputes a full O(cells x layers) close every tick before de-duplicating

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/spatial/grid-tick.ts#applyGridTickToState`
  (`:1116-1124`) calling `#shardParityNoticeForEntry` (`:1010-1047`).
- Why: the notice id is stable (`NOTICE-GRID-SHARD-PARITY-${fieldId}`) and only the first
  notice is pushed, but `shardParityNoticeForEntry` is called unconditionally on every tick
  for every field while the flag is enabled, running the sync close and a 4-shard close over
  all 18 layer rasters before the `state.notices.some(...)` de-duplication. On a 1 m field
  that is two closes (sync + 4-shard) over 18 rasters per field per tick for the rest of the
  run, to produce a notice that is then discarded.
- Fix: check the notice id first and skip the computation when it is already present (or
  compute once per day/phase and cache on the entry).
- Regression scenario:
  - Positive: with the flag on, a second tick on the same field performs no parity
    computation and pushes no duplicate notice.
  - Negative: a changed parity outcome on a later day is still recomputed when the cached
    notice is cleared, so the notice is not permanently stale.

## Enhancement pass summary

- SP-01: Confirmed (High kept; source-verified). Fix improved (whole-cell shards,
  `cellsPerField`, stride anchoring).
- SP-02: Confirmed (Medium kept; source-verified). Fix valid as written.
- SP-03: Confirmed (Low kept; source-verified). Fix improved (bit-exact comparison if kept).
- Corrected: 0. Invalidated: 0. Superseded: 0. Needs-runtime: 0.
- New: NEW-01 (Low), NEW-02 (Low).
- Runtime: not re-probed (no dispatcher probe authorized; fixed setup seed 42, current
  ruleset, "standard diversified farm", 365 days).
