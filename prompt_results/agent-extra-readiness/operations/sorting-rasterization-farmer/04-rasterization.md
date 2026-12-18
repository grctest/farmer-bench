# Stage 4 — Rasterization

**Question:** at `cellM` 1/5/10, does the mask cover exactly the worked prefix and recompute
rather than append on each advance?

## Design intent

`lat.md/scheduler.md#Coverage and zones`: `coverageGridForOrder` synthesises a square grid from
`order.acres`, `rasterizeOrderCoverage` recomputes the worked mask from total zone progress each
advance (never appends), per-zone column slices mean committed cells are not double-counted, and
a headland remainder leaves trailing columns unworked. `lat.md/spatial-internals.md#Cell addressing
and hashing`: `gridGeometryFor` derives cols/rows/cells from metres at 1/5/10 with `ceil`, linear
index `row * cols + col`. `lat.md/spatial-internals.md#Coverage masks` documents the opt-in
polygon rasterizer and explicitly notes its getters are not passed by any live caller.

## What works — source-verified

- **Fresh mask each advance.** `work-orders.ts#rasterizeOrderCoverage` (:1018) allocates a new
  `Float32Array(grid.cells)` and a new `DirtyChunks` on every call; it never reads the prior mask.
  With `add = true` in `rasterizePasses` (:1047) the fresh mask is filled from scratch.
- **Exact worked prefix.** `coverageColumnSlices` (:985) splits grid columns by cumulative zone
  acres with `c0` carried forward (`c0 = c1`, :1006) so adjacent zones cannot share a column;
  `rasterizeOrderCoverage` then calls `spatial/coverage.ts#rasterizePasses` once per column with
  `lengthM = (pct/100) * grid.heightM` (:1032, :1035–1048), marking rows 0..progress for that
  zone's columns. Headland remainder (sum zone acres < order acres) leaves trailing columns at 0.
- **Acres stay authoritative.** `advanceWorkOrder` (:1146) computes `doneAcres` from hours ×
  `areaRateAcH` clipped to remaining acres and per-zone remaining acres (:1184–1223), then derives
  `progressPct = doneAcres/acres*100` (:1307) independent of `doneRuns`. It cross-checks
  `workedFraction(mask) * order.acres` against `doneAcres` within
  `max(4 cells, 1% of acres)` (:1272–1281) and re-derives `doneRuns` via `encodeMaskRuns`
  (:1282). `encodeMaskRuns` (:1093) merges vertically adjacent identical column spans, giving
  lexicographically sorted runs.
- **Grid geometry is canonical.** `coverageGridForOrder` (:930) → `createGridRef` →
  `spatial/grid.ts#gridGeometryFor` (:43): `cols = max(1, ceil(widthM/cellM))`,
  `rows = max(1, ceil(heightM/cellM))`, `cells = rows * cols` — so allocation and run coordinates
  share one authority.

## Gaps / findings

- **F1 — synthesised square, real geometry dead.** With no geometry argument,
  `coverageGridForOrder` sets `widthM = lengthM = sqrt(order.acres * 4046.8564224)` (:956–960).
  No live `advanceWorkOrder` caller passes `coverageOptions`: `scheduler/index.ts:1120` passes
  four args, `tools/registry/scheduler.ts:858` four, `:899` three. The 6th parameter
  `coverageOptions` (:1157) is therefore undefined in every live call, so `useFieldGeometry`
  (:1241) and `usePolygon` (:1237) are false and the real field `widthM`/`lengthM` (available in
  `planOperation` at `registry/scheduler.ts:836`) are unused. The opt-in getters
  `run-config.ts#polygonCoverageMaskingEnabledFor` (:314) and
  `#coverageGeometryFromFieldEnabledFor` (:320) have **zero callers** in `src/`; `zoneStepPolygon`
  (:1054) and `spatial/coverage.ts#rasterizePolygon` are likewise not reached from a live advance.
  `lat.md/spatial-internals.md:61` already documents this. Consequence: the mask is geometrically
  a square fiction (worked area/acres are still exact).
- **F6 — 1 m masks only under ~24.7 acres.** `grid.cells > WORK_ORDER_MASK_CELL_CAP` (100000,
  :896) returns `null` (:976); at 1 m that is ~24.7 acres. Default work-order `cellM` is 10
  (`:634`, `:949`), so normal 40-acre default fields keep a true 10 m mask; an agent explicitly
  choosing `cellM: 1` on the default 40-acre F-001 field (`scenario.ts:710`) always falls back.
- `maskDetail` only distinguishes `full`/`run-cap`/`cell-cap`/`unsupported-resolution`; it does
  not record whether the grid was synthesised, so an agent cannot tell square-synthesis from a
  real-field mask via the read surface.

## Fix

- In `src/farmbench/engine/scheduler/index.ts` near :1120, thread the field's real
  `widthM`/`lengthM` into `coverageOptions` and pass values from
  `run-config.ts#coverageGeometryFromFieldEnabledFor` /
  `#polygonCoverageMaskingEnabledFor` (make those getters live) so zone strips map to the real
  field and a stored `polygon` can be rasterized.
- Add a bounded `geometrySource: 'synthesized-square' | 'field' | 'polygon'` to
  `coverage.maskDetail`/`workOrderCoverageNote` so observability is honest.
- No change to recompute semantics: the fresh-mask pattern is correct.

## Evidence

source-verified: `work-orders.ts#rasterizeOrderCoverage` (:1018) called from
`#advanceWorkOrder` (:1260) called from `scheduler/index.ts:1120`, `tools/registry/scheduler.ts:858/899`;
getter call-sites grepped to zero. No runtime probe.
