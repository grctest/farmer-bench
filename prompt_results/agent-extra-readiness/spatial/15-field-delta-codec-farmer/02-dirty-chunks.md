# Stage 2 — Dirty chunks

Question: does a tick mark the correct 2D grid chunks dirty for each layer?

## What works

- **source-verified** `DirtyChunks` (spatial/grid.ts) is the live authority: `rasterizePasses` marks `chunkOfCell` per worked cell, the grid tick marks chunks on work, rain and hail, and `encodeFieldDelta` reads `dirty.dirtyList()` (sorted).
- **source-verified** chunks are 2D (`chunkRows × chunkCols`, 64×64 cells) and `cellsOfChunk` enumerates short edge chunks correctly.

## Gaps

- `parallel/snapshot-delta.ts#computeDirtyChunks` - the generic diff helper - has no live caller (only `tests/unit/parallel-determinism.test.ts:91`), so two dirty-chunk implementations exist and only one is live.

## Fix

- Delete `computeDirtyChunks` or reuse it in the snapshot path so `DirtyChunks` remains the single authority.
