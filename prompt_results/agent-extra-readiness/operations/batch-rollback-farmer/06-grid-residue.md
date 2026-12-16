# Stage 6 — Grid residue

Question: is the deep-cloned grid raster restored with no mutated cells surviving?

## What works

- **source-verified** the snapshot deep-clones the grid world store (`cloneGridStore`), including
  typed-array rasters, dirty chunks, thermal arrays and zone index caches
  (session-snapshot.ts:35-64).
- **source-verified** the restore clears `session.gridWorld.store` and re-inserts every cloned
  entry, then clears `session.gridWorld.rollupCache.entries` so no cached rollup can reference a
  rolled-back raster (session-snapshot.ts:139-151).
- **source-verified** this is necessary because the grid store holds mutable typed arrays in
  place, unlike the immutable `run.state`.

## Gaps

- Because `invokeBatch` never restores, this correct grid reversion is unreachable from the live
  path: grid mutations made by an early call in a failed batch survive. The clone work in the
  snapshot is currently pure overhead (the snapshot is only used for phase/round metadata).

## Fix

- Wire the restore (stage 5) and add a probe that mutates a grid cell in the first batch call,
  fails in the second, and asserts the cell and dirty bits are unchanged afterwards.
