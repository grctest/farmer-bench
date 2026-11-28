# Stage 1 — Orientation

Under `--seed 1` the agent sees grid geometry via `get_grid_status`, but not per-cell quality channels or the last closed day in structured data. `[SOURCE][RUNTIME]`

## What is exposed

- `get_grid_status` (`src/farmbench/tools/registry/grid.ts:78-183`) returns `fieldId`, `grid` (`cellM`, width/height cells, `chunkCells`), `liveGrid`, `activeOrders`, `dirtyZones`, `snapshotLayers`. `[SOURCE]`
- `bun run farmbench smoke --seed 1` [RUNTIME] → 4 phases, `stateHash e4f7b0d0…`, no grid detail. `[RUNTIME]`
- `src/farmbench/engine/spatial/grid-tick.ts#GridFieldEntry:127-146` holds `lastNightClosed`, `qDay` data via `state.gridQuality`, thermal arrays; `#GridFieldStats:149-162` holds `qDayByZone`, `dirtyClosed`, `checksum` — none reach the tool. `[SOURCE]`

## Verdict

PARTIAL (F1) — geometry is visible, Night-close evidence is not. Fix: project `GridFieldStats` and `lastNightClosed` into `liveGridSummary`.
