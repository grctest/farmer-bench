# Stage 1 — Orientation

Question: under `--seed 1`, does `get_field_status` or observation expose per-cell nutrient/spray state and `cellM`, or only whole-field scalars?

## What works

- `get_grid_status` (`src/farmbench/tools/registry/grid.ts#gridToolEntries`, order 1.7, phase `*`) exposes live grid geometry: `cellM`, `checksum`, `liveChecksum`, `moistureMm`, `zoneMoistureMm`, last Night-close stamp, LOD ladder/degraded flag/warning, cached `qDayByZone` and `fieldQDay` from `lastGridTickStats()`, rollup-cache scope/version, zone strips and headland rows.
- The persisted half is exposed too: `getGridStatus` (`src/farmbench/persistence/grid-snapshots.ts#gridSnapshotStatus`) returns the snapshot id plus per-field/per-layer dirty chunk ids when a run store is attached.
- `get_zone_detail` (`src/farmbench/tools/registry/observability.ts#getZoneDetail`) reports the field grid summary (`cellM`, `widthCells`, `heightCells`, `totalCells`), zone acreage, stand stage, pest/disease level, progress and prescriptions.
- `GRID_LOD_DOWNGRADE` notices reach the Morning briefing via `buildObservation` (`src/farmbench/engine/observe.ts#buildObservation`) when a downgrade happens.

## What is missing

- No tool exposes per-cell nutrient (N/P/K), per-cell spray deposit or per-cell `sprayDamage`. `get_zone_detail`'s `cells` page is synthetic: `Array.from({ length: totalCells }, (_, cellIndex) => ({ cellIdx: cellIndex, zoneId }))` (`observability.ts#getZoneDetail`), so every page row is `{cellIdx, zoneId}` with no soil or spray values.
- `get_field_status` (`observability.ts#getFieldStatus`) reports per-zone soil/stand/prescription summaries and the grid summary only through the zone detail path; it does not publish `cellM` itself.
- Zone `sprayDamage` is persisted on `ZoneState` but only appears in a text alert (`src/farmbench/engine/zone-observability.ts#zoneAlerts`), not as a structured readout.
- The grid's per-cell weather deltas (`precipFactor`, `tempDeltaC`, `hailSwath01`, `driftExposure01`) are never published to the agent.

## Assessment

Orientation is partial: an agent can see that a grid exists, its cell size and closed zone quality, but cannot inspect the per-cell nutrient or spray state that the burn thresholds operate on. It must act blind and infer from zone aggregates.

Runtime behavior: **not re-probed**.
