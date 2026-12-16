# Stage 4 — Headland exclusion

Question: when zone acres total less than field acres, are the leftover rows excluded from every strip and never double-counted?

## What works

- **source-verified** `usableRows = min(rows, floor(rows * weightTotal / fieldAcres))`
  (`grid-tick.ts:589-595`) shrinks the strip area when zones cover less than the field; strips
  are allocated only within `[0, usableRows)`, so rows `usableRows..rows-1` are headland and
  belong to no zone.
- **source-verified** `lat.md/spatial-realism.md#Field zones` documents remaining rows as
  headland, and `field-zones.ts#headlandAcres` publishes the acreage remainder.
- **source-verified** `spatial/io.ts#headlandMask` can derive a mask from zone strips for rollups that exclude headland.

## Gaps

- Because strips are row-based and coverage is column-based, "headland" in the grid world is the bottom rows while in coverage it is the rightmost columns - two different headlands for the same field.

## Fix

- Unify the zone geometry authority (see stage 8).
