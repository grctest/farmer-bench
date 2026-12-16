# Stage 4 — Grid and cache

Question: is the grid deep-copied rather than aliased, and is the rollup cache cleared on restore?

## What works

- `src/farmbench/runner/session-snapshot.ts#cloneGridStore` builds a new `Map` and clones each `GridFieldEntry`: `structuredClone(entry.field)` for the SoA record (typed arrays preserved), a fresh `DirtyChunks` with its bitset restored, sliced thermal arrays, and a structured-cloned `zoneIndexCache` when present (`cloneGridEntry`, lines 44–75) (source-verified).
- `restoreSessionMutable` clears the live store and re-inserts the clones, so later mutations of the restored grid cannot touch the snapshot (and vice versa).
- `session.gridWorld.rollupCache.entries.clear()` runs on restore, so no zone mean computed from rolled-back rasters survives (lines 154–158).

## What is broken or missing

- Only `entries` is cleared; any version counters on the rollup cache are not reset. Because a cleared entries map forces a recompute regardless of version, this is harmless today, but the cache's full mutable state is not restored (F2).

## Evidence

- Source-verified: `session-snapshot.ts` lines 44–75, 152–158; `engine/spatial/parallel/rollup-cache.ts`.
