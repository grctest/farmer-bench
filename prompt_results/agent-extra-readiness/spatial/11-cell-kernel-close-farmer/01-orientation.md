# 1 — Orientation (seed 1)

A seed-1 realism agent can see grid geometry and live moisture/zone means via `get_grid_status`, but not per-cell quality channels or the last closed day.

- `[PROBE]` `bun run farmbench smoke --seed 1` → four phases, day 2 / morning / tick 4, `stateHash e4f7b0d0…`; smoke is `standard`, so no grid.
- `[PROBE]` A `realism_v1` seed-1 run allocated `F-001`: 200 cols × 809 rows, `cellM:1`, 1 zone, `gridTickEnabled:true`; after one `endPhase` the phase was afternoon, tick 1, and `lastGridTickStats()` reported `F-001`.
- `[SOURCE]` `src/farmbench/tools/registry/grid.ts#get_grid_status:78-183` exposes `grid` geometry (cellM, widthCells, heightCells, chunkCells), `liveGrid:{cellM,checksum,moistureMm,zoneMoistureMm}` (conditional on a live world), `activeOrders`, `dirtyZones`, `snapshotLayers`, and `snapshotId`. It does not expose `qDay` per zone, `lastNightClosed`, or the six quality channels.
- `[SOURCE]` `src/farmbench/engine/spatial/layers.ts#QUALITY_CHANNELS` names six channels; `GridFieldEntry` (`grid-tick.ts:127-146`) holds `qDay`, `thermalUnweighted`, `thermalCount`, and `lastNightClosed` — none surfaced by the tool.

**Works:** geometry and live moisture/zone means are observable. **Broken for an agent:** it cannot see the per-cell quality channels or when Night last closed those cells before `end_phase`. **Fix:** add `lastNightClosed`, `qDayByZone`, `qDayChecksum` (hash over `qDay`), and `accumulatorSummary` to `liveGrid` in `tools/registry/grid.ts:69-74`.
