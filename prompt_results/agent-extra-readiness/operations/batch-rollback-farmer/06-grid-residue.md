# 06 — Grid residue

## Question

Is the deep-cloned grid raster restored with no mutated cells surviving?

## What works (in isolation)

`cloneGridStore` / `cloneGridEntry`
(`src/farmbench/runner/session-snapshot.ts`, lines 39–64) deep-clone every
`GridFieldEntry`:

- `field` via `structuredClone` (preserves typed-array layers);
- `dirty` rebuilt from `entry.dirty.snapshot()`;
- `thermalUnweighted` / `thermalCount` via `.slice()`;
- `zoneIndexCache` via `structuredClone` when present.

`restoreSessionMutable` then clears `session.gridWorld.store`, re-inserts the
cloned entries, and clears `gridWorld.rollupCache.entries` so no memo can
reference rolled-back rasters.

`probes/probe-snapshot-restore.seed1.out` (after one `end_phase` to allocate
the grid) shows the mechanism is exact:

| | cell `nitrogenKgHa[0]` | checksum |
|---|---|---|
| original | `98.53699493408203` | `6764c273` |
| after direct mutation | `999` | — |
| after `restoreSessionMutable` | `98.53699493408203` | `6764c273` |

This is the correct capture/restore behaviour for the raster.

## What is broken

1. **The restoration is unreachable through the live batch path.**
   `invokeBatch` snapshots but never restores, so a grid mutation applied by an
   early step survives any later failing step. The fix is the same as F1:
   call `restoreSessionMutable` on failure, or stop claiming transactional
   batches.
2. **Pending zone-commit deltas are a second, un-captured raster seam.**
   `queueZoneCommitDelta` writes into module-level maps
   (`pendingZoneCommitDeltasByWorld`, `src/farmbench/engine/spatial/grid-tick.ts`
   lines 420–460) that are drained by the next grid tick. They are not part of
   `SessionMutableSnapshot` and `restoreSessionMutable` does not clear them.
   Even after wiring restore, a rolled-back zone commit could still be applied
   on the next Night tick. Snapshot/restore needs a
   `clearPendingZoneCommitDeltas(session.gridWorld)` step (or the pending deltas
   must move into `GridWorld`).
3. **No public observation of the restored raster.** `get_grid_status`
   (`src/farmbench/tools/registry/grid.ts` order 1.7) exposes a live checksum
   and, only when a run store is attached, persisted `GridTickSnapshot` records
   (`readLatestGridSnapshots`). A default session has no persistence, so after a
   would-be rollback the agent cannot read the pre-batch raster or a
   "restored" receipt; it can only compare the live checksum by hand.

## Status

- Evidence class: `source-verified` + `runtime-probed (dispatcher)`.
- Outcome: deep clone and restore are correct in isolation; **live batch route
  does not call them**, and pending zone deltas are an additional seam leak.
  See findings F1, F3, F5 in [findings-and-fixes.md](findings-and-fixes.md).

