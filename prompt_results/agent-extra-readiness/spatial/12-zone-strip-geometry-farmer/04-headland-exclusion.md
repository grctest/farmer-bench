# 4 — Headland exclusion

Rows corresponding to unzoned acreage are left unassigned at the tail and never double-counted into a strip.

- `[SOURCE]` `src/farmbench/engine/spatial/grid-tick.ts#zoneStripsForField:328-335` uses `usableRows = min(grid.rows, floor(grid.rows * weightTotal / fieldAcres))`; rows `[usableRows, grid.rows)` are never assigned to any zone. `row` advances only by allocated rows (`:355-365`), so tail rows stay outside every strip.
- `[PROBE]` Zones totaling 40 of 100 acres on a 809-row grid produced `Z1: [{startRow:0, rows:323, cols:200}]`; 486 tail rows were absent from all strips. No strip covered a tail row, and no strip overlapped another.
- `[SOURCE]` `src/farmbench/engine/spatial/io.ts#headlandMask:137-145` returns a copy of the worked mask (`1` inside worked strips, `0` headland) and `#workedMean:148-162` averages over `worked === 1` only, throwing when no cells are worked. `lat.md/spatial-internals.md#Grid IO:69-71` documents both.
- `[PROBE]` `workedMean` / `headlandMask` were not directly probed in this audit (source-verified).

**Works:** headland is structurally excluded by construction. **Broken for an agent:** `get_grid_status` does not report headland row ranges or counts, so the agent cannot confirm the exclusion. **Fix:** add `headlandRows: grid.rows - sum(strip.rows)` and an explicit `headlandRange` to each field's `get_grid_status` row.
