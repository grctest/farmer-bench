# 1 — Orientation (seed 1)

The agent sees zone acres via `get_field_status(include_zones:true)` and grid geometry via `get_grid_status`, but not the strip row ranges that connect them.

- `[PROBE]` `bun run farmbench smoke --seed 1` → 4 phases, day 2 / morning / tick 4, `stateHash e4f7b0d0…` (standard, no grid). A seed-1 `realism_v1` run had `F-001`, 200×809 cells, one zone `Z-01` of 40 acres.
- `[SOURCE]` `src/farmbench/tools/registry/observability.ts#get_field_status:435-490` emits zone rows (`id`, `acres`, soil/stand summary) when `include_zones !== false`; `src/farmbench/tools/registry/grid.ts#get_grid_status:143-180` emits `grid` geometry and `liveGrid.cellM/checksum/zoneMoistureMm`. Neither exports each zone's `startRow/rows/cols` strip.
- `[SOURCE]` `zoneStripsForField` (`grid-tick.ts:316-367`) computes those strips internally and the tool calls it at `tools/registry/grid.ts:56` only to compute `zoneMoistureMm`; the strip objects are discarded.
- `[SOURCE]` `lat.md/spatial-realism.md#Field zones:13` documents acres→full-width row strips with largest-remainder rounding and tail headland.

**Works:** acres and grid dimensions are separately observable. **Broken for an agent:** it cannot see or audit the acreage→row mapping that determines its zone rollups. **Fix:** include `strips: zoneStripsForField(...)` and `coveredCells` per zone in `get_grid_status` rows.
