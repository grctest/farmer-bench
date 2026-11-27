# Stage 4 — Grid and cache

The grid must be deep-copied rather than aliased, and the rollup cache cleared, so restored rasters cannot be referenced by a stale aggregate.

## Intent (docs)

`lat.md/engine-support.md#Zone commits and spatial health` says zone commits bump the memo cache while `applyGridTickToState` advances the grid; `lat.md/runner-internals.md#Session snapshots and perturbation` requires a deep-cloned grid store and cleared roll-up cache.

## Source-verified chain

- `snapshotSessionMutable` calls `cloneGridStore(session.gridWorld.store)` (`session-snapshot.ts:90`). `cloneGridStore` (`:55-63`) iterates every entry and calls `cloneGridEntry` (`:38-52`).
- `cloneGridEntry` creates a new `DirtyChunks(entry.dirty.chunks)` and calls `dirty.restore(entry.dirty.snapshot())` (`:39-40`). `DirtyChunks` allocates its own `Uint8Array` in the constructor (`engine/spatial/grid.ts:215-221`) and `snapshot()` returns `this.bits.slice()` (`:269-271`), so the clone cannot share dirty bits with the live entry.
- The raster `field` is `structuredClone`d and the `thermalUnweighted`/`thermalCount` arrays are `.slice()`d (`:43-46`); `zoneIndexCache` is either omitted or `structuredClone`d (`:48-50`). **No aliasing of any mutable grid field remains.**
- Restore clears the live store and writes the snapshot entries back (`session-snapshot.ts:141-144`), then clears `session.gridWorld.rollupCache.entries` (`:145-147`) so an aggregate computed from a rolled-back raster is recomputed. `session.snapshotCache = null` (`:150`) forces the next `snapshotCached` call (`dispatcher.ts:587-612`) to recompute hash/NAV from the restored run state.

## Verdict

**Functional.** This stage holds honestly in source. The cross-session weakness is not the raster clone but the durable `truncateRunAfter` scope (F1): grid snapshots are deleted by global `snapshot_id > checkpoint` for the whole run, not per session.
