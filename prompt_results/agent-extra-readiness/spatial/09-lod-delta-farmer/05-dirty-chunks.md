# Stage 5 — Dirty chunks

**Question:** drive `computeDirtyChunks`; are changed chunk ids sorted and complete so a delayed
replay knows what changed?

## What works (source-verified)

- `src/farmbench/engine/spatial/parallel/snapshot-delta.ts#computeDirtyChunks` (`:16-40`) compares
  `prev`/`curr` with **exact Float32 inequality** (no epsilon), marks a chunk when any cell in it
  changed, and returns chunk ids in ascending order (`:27,37`). It rejects length mismatch and
  non-positive `chunkCells`. One changed cell dirties its whole chunk, as documented in
  `lat.md/spatial-internals.md#Delta encoding`.
- The live dirty authority is consistent and sorted: `src/farmbench/engine/spatial/grid.ts#DirtyChunks`
  (`:205-267`) with `dirtyList()` (`:251-257`) returning sorted ids; `markAll()` at
  `grid-tick.ts:777`; restore from `record.dirtyBits` at `grid-tick.ts:2145-2147`.
- `get_grid_status` surfaces per-layer `dirtyChunkIds` from persisted deltas to the agent
  (`tools/registry/grid.ts:231-240`; `src/farmbench/persistence/grid-snapshots.ts#gridSnapshotStatus:133-158`).

## What is broken or missing for the AI agent

- **`computeDirtyChunks` has no live caller (M1).** Grep shows references only in its own module,
  `tests/unit/parallel-determinism.test.ts:91`, `tests/unit/engine/grid-audit-fixes.test.ts:563`,
  and `scripts/bench/parallel-bench.ts:198-201`. The live paths use `DirtyChunks.dirtyList()`:
  `grid-tick.ts#encodeFieldDelta:2123` and `#encodeRecordFieldDelta:2145-2147`. So the published
  helper is a parallel reimplementation of dirty detection, not the authority; the two can drift
  (one uses exact diff of two rasters, the other a maintained bitset updated by kernels/coverage).
- The agent has no control to "drive" `computeDirtyChunks` at replay time; the only observable
  dirty list is the already-persisted `dirtyChunkIds` read, so a delayed replay cannot compute
  *what changed between two arbitrary points* through the tool surface — it only sees the chunks
  recorded at the last snapshot.

## Fix

- Make `computeDirtyChunks` the single authority by using it in `encodeRecordFieldDelta`
  (diff the record's base raster against the current raster) or in `encodeFieldDelta`; otherwise
  delete it and document `DirtyChunks` as the sole dirty source.
- If the persona needs arbitrary delayed-point diffs, add a read-only tool that computes dirty
  chunk ids for two persisted layers.

*Evidence: source-verified (grep for callers); no dispatcher probe was run.*
