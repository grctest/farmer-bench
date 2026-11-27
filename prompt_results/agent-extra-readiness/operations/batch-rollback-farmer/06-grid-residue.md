# 06 — Grid residue

## Question
Is the deep-cloned grid raster restored with no mutated cells surviving?

## Documented intent
Docs: deep-cloned grid store and roll-up cache cleared on restore.

## Source-verified trace
`session-snapshot.ts#cloneGridStore`:55-63 + `cloneGridEntry`:38-52 deep-clone `field` via `structuredClone`, dirty chunks, thermal arrays and zoneIndexCache; `restoreSessionMutable`:141-147 clears and re-seeds `gridWorld.store` and clears `rollupCache.entries`. `gridSnapshots` are session options (`dispatcher.ts`:392-394), not part of the batch snapshot.

## Runtime probe
Not probed with a grid-mutating batch; source-verified.

## Verdict
**WORKS (source-verified)** for `gridWorld.store`; **GAP (Medium):** `GridTickSnapshot` is exposed only through `persistence/grid-snapshots.ts#getGridStatus` used by `cli/commands/replay.ts`:103 — no public agent tool exposes a grid raster snapshot to confirm no residue.

## Finding and fix
Add a `get_grid_status` scheduler/observability tool backed by `gridSnapshotStatus`.

**Fix:** Medium
