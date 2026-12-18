# Stage 2 — Dirty chunks

**Question (prompt §3.2):** does a tick mark the correct 2-D grid chunks dirty for
each layer?

## Docs consulted

- `lat.md/spatial-internals.md#Cell addressing and hashing` — `chunkOfCell`,
  `cellOffsetInChunk`, `DirtyChunks` bitset, `hashCells` in chunk order.
- `lat.md/spatial-realism.md#Grid truth` — dirty chunks on work/rain/hail, four
  kernel slices per phase, `gridLiveChecksum` over live bytes.
- `lat.md/spatial-internals.md#Coverage masks` — `rasterizePasses` marks
  `chunkOfCell` per worked cell and bridges work-order progress to dirty chunks.

## What works

- `src/farmbench/engine/spatial/grid.ts#chunkCellRange` (:163-185) derives row/col
  strips from one `GridRef`; `cellsOfChunk` (:188-199) yields linear indices in
  row-major order; short edge chunks at 5/10 m are handled by `min(64, dims-start)`.
- `DirtyChunks` (:205-273) is the live authority: `mark`/`clear`/`isDirty`,
  `markAll`, sorted `dirtyList()` (:251-257), `snapshot`/`restore`. `chunkOfCell`
  (:108-122) maps a cell to its 2-D chunk id.
- `src/farmbench/engine/spatial/grid-tick.ts#applyGridTickToState` merges every
  dirty source over the union (:1789-1815): work orders' `coverage.dirtyChunks`,
  `precipMm > 0` and active hail (`markAll`), plus zone-commit deltas
  (`applyZoneCommitDeltas(..., markDirty: true)`, :1818-1830). No order's coverage
  replaces the rest. The kernel slice then visits `entry.dirty.dirtyList()`
  (:916-1000); Night closes and clears chunks (:1348-1471).
- `coverage.ts#rasterizePasses` marks chunks via `chunkOfCell` on each worked cell,
  so work-order progress and dirty bits stay aligned.

## What is broken or missing

- **`computeDirtyChunks` has no live caller (L1).** The generic diff helper in
  `src/farmbench/engine/spatial/parallel/snapshot-delta.ts#computeDirtyChunks:16-40`
  is referenced only by `tests/unit/parallel-determinism.test.ts:91,101`,
  `tests/unit/engine/grid-audit-fixes.test.ts:50,563`, and
  `scripts/bench/parallel-bench.ts:31,198,201`. `lat.md/spatial-internals.md:49-51`
  presents it as the way dirty chunks are found for snapshots/replay, but the
  live snapshot path never calls it — it reads `DirtyChunks.dirtyList()` via
  `grid-tick.ts#encodeFieldDelta:2123` / `#encodeRecordFieldDelta:2145-2147`.
  Two dirty-chunk implementations exist and only one is live.

## Fix

- Either make `computeDirtyChunks` the single authority by calling it from
  `encodeRecordFieldDelta` (diffing the record's base raster against the current
  raster), or delete it from `snapshot-delta.ts` and remove its `lat.md` claim,
  leaving `DirtyChunks.dirtyList()` as the documented single source.

**Evidence label:** source-verified + committed-artifact (test/bench inventory).
