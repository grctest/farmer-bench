# Stage 5 — Dirty chunks

Question: drive `computeDirtyChunks`; are changed chunk ids sorted and complete so a delayed replay knows what changed?

## What the source shows

- `computeDirtyChunks` (`src/farmbench/engine/spatial/parallel/snapshot-delta.ts:21`) iterates chunks ascending, flags a chunk on exact Float32 inequality, and returns ascending unique ids. Complete and sorted by construction.
- **Live caller: none.** A repo-wide grep finds only `scripts/bench/parallel-bench.ts:198-203` and tests. The live tick tracks dirtiness with the `DirtyChunks` bitset (`src/farmbench/engine/spatial/grid.ts:212`), whose `dirtyList()` returns ids in ascending order (`grid.ts:258-264`), and coverage masks mark chunks through `chunkOfCell` (`src/farmbench/engine/spatial/coverage.ts`).
- The persisted delta path takes `entry.dirty.dirtyList()` (`src/farmbench/engine/spatial/grid-tick.ts:1600-1616`) or a snapshot's dirty bits (`grid-tick.ts:1636-1655`), never `computeDirtyChunks`.
- `lat.md/spatial-internals.md#Delta encoding` names `computeDirtyChunks` as the function that "finds changes"; in the shipped engine that role belongs to `DirtyChunks`.

## Correctness notes

- `computeDirtyChunks` treats a missing array element as `0` (`prev[i] ?? 0`), so a hole-vs-zero difference is invisible; Float32Arrays have no holes in practice.
- It does not validate that `chunkCells` divides the raster; the live codec instead derives per-chunk lengths (`chunkLens`) for 2-D grids.

## Verdict

**Helper: PASS (sorted, complete).** **Live use: FAIL** — published but uncalled outside the bench. For an agent-facing "delayed replay knows what changed" guarantee, the live truth is the dirty bitset plus `chunkLens`, which is sorted and authoritative; the documented helper is dead weight and could mislead future wiring.
