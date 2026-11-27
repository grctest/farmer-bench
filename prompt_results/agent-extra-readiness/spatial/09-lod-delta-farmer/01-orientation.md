# 1 — Orientation (seed 1)

The seeded briefing exposes notices generically but has no dedicated LOD/cellM section; the chosen `cellM` is only visible through `get_grid_status` when a grid world is attached.

- `[PROBE]` `bun run farmbench smoke --seed 1` → four phases, day 2 / morning / tick 4, `stateHash e4f7b0d0…`. Smoke allocates no grid (`standard`).
- `[PROBE]` A `realism_v1` seed-1 `createRun` allocated `F-001` at `cellM:1`, 200×809 cells, `gridTickEnabled:true`; no LOD warning appeared because the 16.7 MB estimate is under the 256 MB cap.
- `[SOURCE]` `src/farmbench/engine/spatial/grid-tick.ts#applyGridTickToState:836-848` emits a `GRID_LOD_DOWNGRADE` notice (code constant at `:124`) into `state.notices` when `entry.lodWarning !== null && !entry.lodWarned`. `src/farmbench/engine/observe.ts#buildObservation` projects `state.notices` into `NoticeObservation` (`:2449-2451`), so a downgrade does reach the agent's morning briefing as a notice.
- `[SOURCE]` `src/farmbench/tools/registry/grid.ts#liveGridSummary:39-75` returns `cellM` and raster checksum, but only with a live `gridWorld` context; `get_grid_status` has no LOD-specific field.

**Works:** a real downgrade would be visible as a notice plus `liveGrid.cellM`. **Broken for an agent:** no dedicated briefing line/key; an agent cannot tell "degraded" from "chosen 5 m" without parsing notice text. **Fix:** add `lod: {cellM, degraded, warning, ladder}` to `buildObservation` and to `get_grid_status` for grid-enabled runs.
