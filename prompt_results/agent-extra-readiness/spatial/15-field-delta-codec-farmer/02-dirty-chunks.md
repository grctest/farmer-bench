# Stage 2 — Dirty chunks

Question: does a tick mark the correct 2D grid chunks dirty for each layer?

## What the source shows

- Per-field dirty tracking is a 2-D `DirtyChunks` bitset sized by `field.grid.chunks` (`src/farmbench/engine/spatial/grid.ts:212-280`), marked by coverage (`chunkOfCell` in `src/farmbench/engine/spatial/coverage.ts`), by weather (`markAll` on rain/hail, `src/farmbench/engine/spatial/grid-tick.ts:1274-1278`) and by work coverage (`grid-tick.ts:1266-1272`).
- The bitset is per field, not per layer: one dirty set covers all layers of that field. `dirtyList()` is ascending and unique (`grid.ts:258-264`). `encodeRecordFieldDelta` reuses the same set for every layer (`grid-tick.ts:1636-1655`).
- `computeDirtyChunks` from the bench module (`src/farmbench/engine/spatial/parallel/snapshot-delta.ts:21`) has no live caller; the live "what changed" truth is the bitset.

## Verdict

**PASS with a caveat.** Chunks are marked correctly and deterministically, but dirtiness is field-wide rather than per layer, so a layer with no changes is still encoded as a (empty-payload) delta record. That is wasteful, not wrong.
