# Stage 6 — Grid residue

Question: is the deep-cloned grid raster restored with no mutated cells surviving?

## What works

- **source-verified** `cloneGridStore` / `cloneGridEntry`
  (`runner/session-snapshot.ts:38-63`) deep-clone every `GridFieldEntry`: the SoA `field` typed arrays
  via `structuredClone`, a fresh `DirtyChunks` with restored bits, sliced thermal arrays, and a cloned
  `zoneIndexCache`. This is necessary because the grid store holds mutable arrays in place, unlike
  the immutable `run.state` (`lat.md/design-decisions.md#Immutable state`).
- **source-verified** `restoreSessionMutable:141-147` clears `session.gridWorld.store`, re-inserts
  every cloned entry, and clears `rollupCache.entries` so no cached zone mean can reference the
  rolled-back raster (`lat.md/runner-internals.md:45` documents this). The persisted companion
  `snapshotFieldGrid`/`restoreFieldGrid` round-trip is described at
  `lat.md/spatial-realism.md#Grid snapshots`.
- **source-verified** `get_grid_status` (`tools/registry/grid.ts:138`) exposes `dirtyChunkIds`,
  `deltaChecksum`, `snapshotId`, a live checksum and `dirtyZones` (:214-251) — enough to notice that
  dirty chunks changed across a batch.

## Gaps

- **The correct grid reversion is unreachable from the live path.** `invokeBatch:1812-1822` never
  restores, so grid mutations made by an early call in a failed batch survive. Live caller chain:
  `providers/session.ts:1191` → `invokeBatch` → `invokeToolInternal` → tool handler mutating
  `session.gridWorld.store` in place → no restore. The snapshot's grid clone is currently pure
  overhead: `invokeBatch` uses the snapshot only for phase/round/idempotency metadata (:1800-1806).
- `gridWorld.lastStats` (`engine/spatial/grid-tick.ts:1860`, read by `get_grid_status` live summary) is
  **not captured** by `snapshotSessionMutable`, so even a wired restore would leave stale grid
  telemetry that an agent could mistake for a successful reversion.
- `get_grid_status.snapshotLayers` read the persisted grid snapshot store, not the in-memory grid world
  that a batch mutates, so they cannot directly prove the intra-batch raster was restored.

## Fix

- Wire the restore (stage 5) and extend the snapshot with `gridWorld.lastStats` (stage 2).
- Add a probe that mutates a grid cell in batch call A, fails call B, then asserts the cell value,
  `DirtyChunks` bits and `liveGrid` checksum equal the pre-batch values.

## Evidence

source-verified; no runtime probe.
