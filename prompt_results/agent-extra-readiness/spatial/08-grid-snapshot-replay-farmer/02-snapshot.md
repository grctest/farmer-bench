# 2 — Snapshot

`snapshotFieldGrid` produces a checksummed version-1 record from the field's live grid world.

- `[SOURCE]` `src/farmbench/runner/session-commit.ts#snapshotSessionGrid:28-43` iterates `session.gridWorld.store.values()` and calls `snapshotFieldGrid(entry.seed, entry.field.grid.fieldId, session.gridWorld)` — a live commit caller, not a test-only helper.
- `[SOURCE]` `src/farmbench/engine/spatial/grid-tick.ts#snapshotFieldGrid:1068-1081` delegates to `io.ts#snapshotGrid` and appends `thermalUnweighted`/`thermalCount` arrays used by the zero-GDD Night fallback. `io.ts#snapshotGrid:42-77` copies every layer, `tickWeight`, `tickWeightThermal`, `runningDayQ`, `qDay`, dirty bits, soil bounds, and computes `checksum = hashCells(grid, LAYER_NAMES)` over all rasters.
- `[PROBE]` On a seed-1 realism world (`F-001`, 161,800 cells): record keys = `version,fieldId,widthM,heightM,cellM,rows,cols,layers,tickWeight,tickWeightThermal,runningDayQ,qDay,dirtyBits,fieldCapacityMm,wiltingPointMm,checksum,thermalUnweighted,thermalCount`; `version:1`, checksum `873589a8`, 18 layer arrays, dirty-bit count 1785; two consecutive snapshots had the same checksum (stable).

**Works:** the record is complete, JSON-safe, and deterministic. **Broken for an agent:** no tool exposes a snapshot action; the checksum reaches the CLI replay output only after a commit. **Fix:** expose a `snapshot_grid` tool that returns `{fieldId, checksum, snapshotId}` after a commit, so an agent can verify its own mid-season action.
