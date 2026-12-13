# Findings and fixes (12 — Zone-strip geometry farmer)

Severity counts: **1 high, 1 medium, 2 low**. Source-only audit; runtime not re-probed.

---

## HIGH-1 — Zone quality strips split rows while coverage splits columns

**Evidence.**
- `src/farmbench/engine/spatial/grid-tick.ts#zoneStripsForField` (`grid-tick.ts:376-432`) apportions `field.grid.rows` and emits full-width bands `{ startRow, startCol: 0, rows, cols: grid.cols }`.
- `src/farmbench/engine/scheduler/work-orders.ts#coverageColumnSlices` (`work-orders.ts:974-1003`) implements "zones split width, share length" and assigns each zone a column range; `#zoneStepPolygon` (`work-orders.ts:1048-1084`) and `#rasterizeOrderCoverage` (`work-orders.ts:1012-1045`) work those columns.
- Zone state itself carries `stripWidthM` (`src/farmbench/engine/crop-zones.ts:244-260`) and the opening layout is described as full-width strips (`scenario.ts:318-363`).
- Both geometries are live: strips feed `closeNightChunks` (`grid-tick.ts:982`) and `get_grid_status` (`src/farmbench/tools/registry/grid.ts:67`); columns feed work-order coverage.

**Impact.** For a 70/30 field the quality close attributes cells top/bottom while the work is done left/right. Per-zone `q_day`, nutrient and moisture means are wrong for every multi-zone field, and the agent-facing strip display contradicts the work-order model.

**Fix.** Pick one authority. Given `stripWidthM` and the coverage physics, change `zoneStripsForField` to emit column slices (same acres apportionment over `grid.cols`, `rows: grid.rows`, `cols: sliceWidth`), or change `coverageColumnSlices` to rows. Add an invariant asserting both partitions produce the same zone → cell sets, and surface the same model in `get_grid_status`.

---

## MEDIUM-1 — Zero-row zones stay acres-weighted as quality 1

**Evidence.** `zoneMean` returns 1 for empty strips (`src/farmbench/engine/spatial/layers.ts:208-210`); `qDayRollup` returns 1 for empty cell lists (`src/farmbench/engine/spatial-nutrients-spray-health.ts:1206-1210`); both field rollups weight that 1 by the zone's acres (`spatial-nutrients-spray-health.ts:1210-1214`, `layers.ts:217-235`).

**Impact.** A zone squeezed to zero rows pulls the field mean toward 1 (upward) instead of being neutral by exclusion. At 1 m the bias is small; at 5/10 m or with an uneven split it can be material, and it makes the "neutral" claim misleading.

**Fix.** Exclude zero-cell zones from the field weighting (renormalise over contributing zones), or report both `fieldQDay` and `fieldQDayCoveredOnly` so the agent can see the difference. Document the chosen semantics in `lat.md/spatial-realism.md#Field zones`.

---

## LOW-1 — `usableRows` floor can leave a phantom headland row

**Evidence.** `src/farmbench/engine/spatial/grid-tick.ts:394-400`: `Math.floor((grid.rows * weightTotal) / fieldAcres)` with float division. When zone acres nominally equal field acres, a ratio like `0.9999999` floors to `rows − 1`.

**Impact.** One unassigned row and a one-row `headlandRows` report on a fully zoned field; conservative, never double-counted.

**Fix.** Round with an epsilon (`Math.floor(x + 1e-9)`) or clamp to `grid.rows` when `abs(weightTotal − fieldAcres) <= ZONE_ACRES_TOLERANCE`.

---

## LOW-2 — No strip-indexed hash; mis-mapping is invisible to checksums

**Evidence.** `hashCells` (`src/farmbench/engine/spatial/grid.ts:295-345`) hashes whole rasters; `refreshChecksum` calls it with all layers (`grid-tick.ts:523-530`). No digest is computed over the zone → cell index lists.

**Impact.** A correct raster with a wrong strip mapping still passes every checksum; only manual comparison of `qDayByZone` against a second mask would catch it.

**Fix.** Include a digest of the zone cell-index lists (or of strip geometry) in `GridFieldStats`/`get_grid_status`, so geometry regressions change an observable value.
