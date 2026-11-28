# Stage 4 — Grid and cache

The grid must be deep-copied, not aliased, and the rollup cache cleared on restore.

## Intent (docs)

`lat.md/engine-support.md#Zone commits and spatial health`: grid and rollup-cache restore obligations; `lat.md/runner-internals.md#...`: deep-cloned grid store.

## Source-verified

- `src/farmbench/runner/session-snapshot.ts#cloneGridEntry:38-52` creates a fresh `DirtyChunks`, `structuredClone`s the field SoA record, slices the thermal arrays and clones `zoneIndexCache`. `#cloneGridStore:55-63` applies it to every entry. **[source-verified]**
- `restoreSessionMutable:141-147` clears the live store and re-inserts the cloned entries, then clears `gridWorld.rollupCache.entries` so a rollup computed before the failed batch cannot reference rolled-back rasters. **[source-verified]**
- Durable grid rows are reverted by `run-store.ts#truncateRunAfterImpl:1049` (`DELETE FROM grid_snapshot WHERE run_id = ? AND snapshot_id > ?`). **[source-verified]**

## Verdict

**In-memory copy is correct; the durable rollback is not session-scoped** (F1). Two sessions on one run share the same `run_id` watermark, so one session's restore can delete the other's committed `grid_snapshot` rows.
