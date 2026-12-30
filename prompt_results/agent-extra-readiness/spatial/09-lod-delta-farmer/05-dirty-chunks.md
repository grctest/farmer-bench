# 5. Dirty chunks — changed chunk ids sorted and complete

## What the design says

`lat.md/spatial-internals.md#Delta encoding`: chunks are sorted ascending and `computeDirtyChunks` flags a chunk on exact Float32 inequality (no epsilon), so a single changed cell dirties its whole chunk. The grid tick tracks per-chunk dirty state and work-order coverage marks chunks dirty through `chunkOfCell`.

## Source check

- `snapshot-delta.ts#computeDirtyChunks` walks every chunk (`Math.ceil(curr.length / chunkCells)`), compares `prev[i] !== curr[i]`, breaks on the first changed cell in a chunk, and pushes `chunkIndex` in ascending order. It throws on length mismatch or non-positive/non-integer `chunkCells`.
- **Live path is different:** `grid-tick.ts` does not call `computeDirtyChunks`. Live dirty tracking is `grid.ts#DirtyChunks` (a bitset): `ensureFieldGrid` marks all, coverage rasterizers mark `chunkOfCell`, rain/hail mark all, and persistence encodes chunks from `record.dirtyBits` (`encodeRecordFieldDelta`). `computeDirtyChunks` appears only in `scripts/bench/parallel-bench.ts` and unit tests.
- `coverage.ts#rasterizePasses` / `#rasterizePolygon` mark chunks via `chunkOfCell`; this is how a work-order pass reaches the dirty set.
- `DirtyChunks.dirtyList()` returns ascending ids used by `encodeFieldDelta` and `GridFieldStats.dirtyChunkIds`.

## Probe evidence (seed 1)

`probe-04-dirty-delta.seed1.ts`:

- 40 cells, `chunkCells=8`, changes at cells 3, 17 and 39 → `computeDirtyChunks` returns `[0, 2, 4]` (edge chunk 4 included), sorted ascending and complete.
- Reversed inputs produce the same `[0, 2, 4]` (symmetric comparison).
- Length mismatch throws `"prev/curr length mismatch"`.
- Live 2-D delta: after two `end_phase` calls, the session's `encodeFieldDelta('1', fieldId, 'moistureMm')` reports all 52 chunks dirty with a `chunkLens` array aligned to `gridChunks`, and the chunk count matches `grid.chunks`.

## Works

- The helper is sorted, complete and exact-float (`!==`), which is what a delayed replay needs.
- The live bitset path produces the same sorted ascending chunk list for encoding, including short edge chunks at 5/10 m (handled by `encodeChunkSlices` + `chunkLens`).

## Defects

- **F-03 (medium) `computeDirtyChunks` has no live caller.** The published helper named by the docs is used only in `scripts/bench/parallel-bench.ts` and tests; a reader could assume live replay computes dirty chunks with it. Either call it in the replay/verification seam or document that live dirty state is the `DirtyChunks` bitset.
- **F-01 (high) reachability:** the live dirty-chunk path is only exercised for gridded fields; newly leased/auctioned fields have no `gridRef` and never enter the grid tick.

## Fix directions

1. Add a live consumer for `computeDirtyChunks` (e.g. replay-side verification that the persisted bitset equals the recomputed diff) or mark it clearly as a test/bench helper in `lat.md/spatial-internals.md#Delta encoding`.
2. Keep the exact-inequality contract; do not add an epsilon without revisiting the checksum contract.

## Evidence

- `probes/probe-04-dirty-delta.seed1.ts` / `.out`
- `src/farmbench/engine/spatial/parallel/snapshot-delta.ts#computeDirtyChunks`
- `src/farmbench/engine/spatial/grid.ts#DirtyChunks`, `#chunkOfCell`
- `src/farmbench/engine/spatial/grid-tick.ts#encodeFieldDelta`, `#encodeRecordFieldDelta`
