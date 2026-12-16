# Stage 1 — Orientation

Question: under `--seed 1`, does `get_field_status`/observation expose per-cell nutrient/spray state and `cellM`, or only whole-field scalars?

## What works

- **source-verified** `get_zone_detail` (`tools/registry/observability.ts:1290-1370`) publishes the
  grid geometry: `grid: { cellM, widthCells, heightCells, totalCells }`, paginated `cells`,
  `cellsTotal`, `nextCursor`, plus zone acres, crop stage, yield potential, pest/disease levels
  and prescriptions.
- **source-verified** `get_field_status` reports whole-field soil, stand and quality scalars, and
  the observation carries field soil and quality.

## Gaps

- **Per-cell values are not exposed.** Each paginated cell row is only
  `{ cellIdx, zoneId }` (observability.ts:1319-1324): no cell nutrient, spray deposit, damage or
  `qDay` is readable through any agent tool. The agent can only see whole-field soil and the
  zone `progress` record.
- **Zone cell assignment is wrong.** `cells` is
  `Array.from({ length: totalCells }, (_, i) => ({ cellIdx: i, zoneId }))` over the *whole field
  grid*, so every cell in the field is labelled with the requested zone id, ignoring the zone's
  real column slices (`coverageColumnSlices`). A per-zone read therefore reports the entire
  field as that zone.

## Fix

- In `get_zone_detail`, derive the zone's real cell set (or at least column slice) from
  `coverageColumnSlices`/zone strip geometry, and include per-cell `nitrogenKgHa`,
  `phosphorusKgHa`, `potassiumKgHa`, `sprayDeposit`, `damage01` and `qDay` in each row (bounded
  and paginated).
