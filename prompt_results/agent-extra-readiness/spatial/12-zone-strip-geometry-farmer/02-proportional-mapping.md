# Stage 2 — Proportional mapping

**Question (prompt §3.2).** With zones of 70/30 acres, do strip row counts track the acreage shares
rather than splitting cells evenly?

## What works (source-verified)

`src/farmbench/engine/spatial/grid-tick.ts#zoneStripsForField` (:632–688) maps acreage to rows:

- Each zone acreage is clamped to `[0, fieldAcres]` and summed (`:639–644`); a total beyond
  `fieldAcres + ZONE_ACRES_TOLERANCE` throws (`:645–649`), the same bound documented in
  `lat.md/spatial-realism.md#Field zones` (:13).
- `usableRows = min(grid.rows, floor(grid.rows * weightTotal / fieldAcres))` (`:650–656`).
- `exact[i] = usableRows * weights[i] / weightTotal`, then `allocation = floor(exact)`
  (`:657–660`). The leftover rows are handed out by descending fractional part with an index
  tie-break (`:661–675`) — largest-remainder rounding, exactly as documented
  (`lat.md/spatial-realism.md#Field zones` :13).
- Strips are emitted in zone order as full-width bands covering contiguous rows
  (`{startRow, startCol: 0, rows, cols: field.grid.cols}`, `:676–687`).

For a 70/30 field of 100 acres on a 100-row grid, `usableRows = 100`, `exact = [70, 30]`, giving
70 and 30 rows (not 50/50). With a headland (`weightTotal < fieldAcres`), the shares scale over
`usableRows`, so proportionality is preserved over the worked region.

## What is broken / missing for the agent

- Proportionality holds over *rows*, but the work-order coverage path splits the same zones into
  *columns* (`src/farmbench/engine/scheduler/work-orders.ts#coverageColumnSlices` :985–1009). A
  70/30 zone pair therefore receives 70/30 **rows** in grid truth and 70/30 **columns** in work
  coverage — different physical cells. This is finding F1; it means "acres → cell strips" has two
  answers depending on which subsystem is asked.
- The agent cannot see the acreage/share inputs in the strip readout (finding in stage 1), so it
  cannot independently confirm the 70/30 row split from `get_grid_status` alone.

## How to fix

Adopt one canonical zone→cell layout shared by `zoneStripsForField` and `coverageColumnSlices`
(see `findings-and-fixes.md#f1-high`). Publish `acres`/`share` next to each strip row.

**Docs:** `lat.md/spatial-realism.md#Field zones`, `lat.md/scheduler.md#Coverage and zones` (:27–33).
**Runtime:** not re-probed.
