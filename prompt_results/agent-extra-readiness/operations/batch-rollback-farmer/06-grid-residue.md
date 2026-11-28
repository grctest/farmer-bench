# 06 — Grid residue

## Question
Is the deep-cloned grid raster restored with no mutated cells surviving?

## Documented intent
`lat.md/runner-internals.md#Session snapshots and perturbation`: deep-cloned grid store, roll-up cache cleared on restore.

## Source-verified trace
`src/farmbench/runner/session-snapshot.ts#cloneGridEntry:38-52` deep-clones `field` via `structuredClone`, copies `DirtyChunks`, thermal arrays and `zoneIndexCache`; `#cloneGridStore:55-63` clones the whole map. `#restoreSessionMutable:141-147` clears/re-seeds `gridWorld.store` and clears `rollupCache.entries` so stale roll-ups are recomputed. **Now fixed:** `src/farmbench/persistence/grid-snapshots.ts#getGridStatus:156` is consumed by `src/farmbench/tools/registry/grid.ts:115` behind the public `get_grid_status` tool (`registry/grid.ts:82`), which reports grid geometry, coverage, dirty-zone ids and persisted snapshot id — the stale "no public grid snapshot tool" finding is resolved.

## Verdict
**WORKS (source-verified)** for `gridWorld.store`; the agent now has a public read to confirm grid/coverage state.

## Fix
None. (A grid-mutating batch probe would strengthen evidence; none was run this pass.)

**Evidence:** source-verified (`session-snapshot.ts#cloneGridStore`, `#restoreSessionMutable:141-147`, `registry/grid.ts#get_grid_status`, `grid-snapshots.ts#getGridStatus`).
