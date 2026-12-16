# Stage 1 — Orientation

Question: under `--seed 1`, does the agent see each zone's acres, grid dimensions and strip row ranges before it acts?

## What works

- **source-verified** `get_grid_status` (`tools/registry/grid.ts:60-100`) publishes, per field,
  `zoneStrips` as `{ startRow, startCol, rows, cols, coveredCells }` for each zone, plus `cellM`,
  rows/cols and the covered-row count (`liveGridSummary`, grid.ts:75-100).
- **source-verified** `get_zone_detail` publishes each zone's acres and the grid geometry
  (`observability.ts:1290-1370`), and `zoneStripsForField` is the function that produced the strips.
- **source-verified** the strips are derived from `field.acres` and the zone acreage list
  (`grid-tick.ts:571-627`).

## Gaps

- The grid status block reports strip rows/cols but not the headland exclusion (the rows beyond `usableRows`), so the agent cannot see which rows are unworked.
- `get_zone_detail`'s cell listing does not use the strips; it lists all field cells labelled with the requested zone.

## Fix

- Add `headlandRows`/`headlandCells` to `liveGridSummary`, and reuse `zoneStripsForField` in `get_zone_detail` so both reads agree.
