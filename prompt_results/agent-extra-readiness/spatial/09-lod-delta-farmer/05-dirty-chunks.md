# 5 — Dirty chunks

`computeDirtyChunks` is deterministic but bench-only; live grids use `DirtyChunks` bitsets directly.

- `[SOURCE]` `src/farmbench/engine/spatial/parallel/snapshot-delta.ts#computeDirtyChunks:21-45` compares exact Float32 inequality (no epsilon) over fixed `chunkCells` slices and returns ascending chunk ids. Its live callers are **none in `src/`**: grep finds only `scripts/bench/parallel-bench.ts:198,201`.
- `[SOURCE]` Live dirty state is `src/farmbench/engine/spatial/grid.ts#DirtyChunks` (`markAll`/`mark`/`clear`/`dirtyList`/`snapshot`); `grid-tick.ts:915-919` marks chunks on work orders, rain or hail; `:542-543,748` reads `dirtyList()`; `snapshotFieldGrid:1075` persists the dirty-bit snapshot; `encodeFieldDelta:1194` uses `entry.dirty.dirtyList()` directly. `lat.md/spatial-internals.md#Delta encoding:41-43` names `computeDirtyChunks` as the detector, which is true for the bench codec but not for the live 2-D grid.
- `[PROBE]` `computeDirtyChunks(prev, curr, 64)` with two changed cells returned `[0,6]` — ascending, complete for the changed cells' chunks. `getGridStatus` after a real SQLite commit reported dirty chunk ids for 18 layers (`compaction01` listed 0..51), sourced from persisted `gridChunks`, not from `computeDirtyChunks`.
- `[SOURCE]` `src/farmbench/engine/spatial/coverage.ts#rasterizePasses` separately marks dirty chunks from work passes (`lat.md/spatial-internals.md#Coverage masks:49-53`).

**Works:** exact, sorted dirty detection exists in both codecs. **Broken for an agent:** the doc-named detector is not the one on the live replay path; no tool reports the current dirty-chunk count. **Fix:** either route `computeDirtyChunks` into `encodeChunkSlices` (danger: 2-D edge chunks need `chunkLens`) or relabel it bench-only and add `dirtyChunkIds` to `get_grid_status` live rows.
