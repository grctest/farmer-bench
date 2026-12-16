# Stage 2 — Proportional mapping

Question: with zones of 70/30 acres, do strip row counts track the acreage shares rather than splitting cells evenly?

## What works

- **source-verified** `zoneStripsForField` (`grid-tick.ts:571-627`) clamps each zone's acres to the
  field, computes `usableRows = floor(rows * weightTotal / fieldAcres)`, then
  `exact = usableRows * weight / weightTotal`, floors each, and distributes the remainder by
  largest fraction (ties by zone index) (`:596-614`).
- **source-verified** for 70/30 acres on a 100-row usable grid, exact shares are 70 and 30; with a
  rounding remainder the row counts differ by at most one from the exact share.
- **source-verified** the strip is full-width (`startCol: 0`, `cols: grid.cols`) and zones are laid out consecutively from row 0 (`:615-625`), so strips are non-overlapping and ordered.

## Gaps

- The share is based on `field.acres`, not the sum of the actual grid cells' area, so a `ceil`-inflated grid means the row count per acre is approximate.

## Fix

- Use the grid's real area (`rows*cols*cellM²` converted to acres) as the denominator for exactness.
