# Stage 1 — Orientation

## Question

Under `--seed 1`, does the agent see grid snapshot ids, checksums, and a replay path through the public tool surface?

## Intended contract (docs)

`lat.md/spatial-realism.md#Grid snapshots` (lines 25–29) states that grid state is persisted beside farm state "so realism replay can restore rasters exactly," naming `snapshotFieldGrid`/`restoreFieldGrid` and the fixed `GRID_TICKS_PER_YEAR` cadence, with snapshots bound to phase commits. `lat.md/persistence-formats.md#Grid snapshots` (lines 31–35) does the same for the SQLite module. `lat.md/tools.md#Observations` (lines 19–25) promises compact agent views of farm truth, and `lat.md/tool-domains.md#Schema fallbacks` (lines 31–35) describes argument enabling. A replay-capable agent should therefore be able to discover a snapshot id/checksum and a read-only replay path before acting.

## What works

- Realism grid truth is live under the seed. `--seed 1` + `rulesetId: 'realism_v1'` + `cellM: 10` gives `gridTickEnabled: true` and one gridded field `F-001` with a 20×81 cell reference (`.probe-s08-core.ts`, `.probe-s08-orient.ts`).
- A live checksum is published on the public tool surface: `get_grid_status` returns `liveGrid.checksum` from `src/farmbench/tools/registry/observability.ts#liveGridSummary` (line 396), and the tool is registered at line 405 (probe: `get_grid_status` `ok: true`).
- `buildObservation` (`src/farmbench/engine/observe.ts#buildObservation`) is live and rich (31 keys), matching `lat.md/tools.md#Observations`.

## What is broken or missing for an AI agent

- **No snapshot id or digest in the observation.** The `--seed 1` probe serialized `buildObservation` and found no grid-snapshot key: `observationMentionsGridSnapshot: false`; no `GRID-SNAPSHOT`/`grid_snapshot`/`snapshotFieldGrid` strings. The agent cannot tell that a persisted record exists or which one is newest.
- **No snapshot/replay tool.** Tool-name enumeration over the full registry returned only `get_grid_status` and `report_grid_outage` for `/grid|snapshot|replay|raster/`; the first is geometry/coverage, the second is a power-event tool. Six plausible names (`snapshot_field_grid`, `restore_field_grid`, `get_grid_snapshot`, `read_grid_snapshot`, `replay_grid`, `get_grid_snapshots`) were all rejected by `invokeTool` (`.probe-s08-orient.ts`: all `false`).
- **No public API export.** `snapshotFieldGrid`, `restoreFieldGrid`, `encodeFieldDelta`, `persistGridSnapshots`, and `readLatestGridSnapshots` appear in none of `src/farmbench/index.ts`, `ops-surface.ts`, or `public/*`. A source-reading caller can find them; a tool-calling agent cannot.
- **`liveGrid` is null before the first tick.** At session creation the same `get_grid_status` call returns `liveGrid: null` even though the field carries a grid reference, so the checksum only appears after a grid tick has allocated rasters.

## Fix

1. Add a read-only `get_grid_snapshots` tool to `src/farmbench/tools/registry/observability.ts#observabilityToolEntries` that calls `store.readLatestGridSnapshots(runId)` and returns `{fieldId, seed, checksum, snapshotId, recordHashPrefix}` per field.
2. Add a compact `gridSnapshots` view to `src/farmbench/engine/observe.ts#buildObservation` with the newest snapshot id, checksum per field, and the name of the replay tool.
3. Re-export the grid snapshot helpers from `src/farmbench/public/persistence.ts` / `public/engine-*.ts` and regenerate `api-manifest.json`.

## Evidence citations

`src/farmbench/tools/registry/observability.ts#liveGridSummary:396`, `#getGridStatus:405`; `src/farmbench/tools/registry.ts#TOOL_REGISTRY:359`; `src/farmbench/engine/observe.ts#buildObservation`; `src/farmbench/engine/spatial/grid-tick.ts#gridTickEnabled:217`; `--seed 1` probes `.probe-s08-core.ts` fields `observationMentionsGridSnapshot`, `gridSnapshotReplayTools`, and `.probe-s08-orient.ts` fields `gridDataKeys`, `firstGrid`, `inventedToolResults`.
