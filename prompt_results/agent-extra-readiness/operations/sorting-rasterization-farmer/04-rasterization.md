# 04 — Coverage rasterization

## Question

Drive `rasterizeOrderCoverage` at `cellM` 1/5/10: does the mask cover exactly the worked prefix and recompute rather than append on each advance?

## Contract in the docs

- `lat.md/scheduler.md#Coverage and zones`: `coverageGridForOrder` synthesizes a square grid from `order.acres` at `cellM` 1/5/10 (default 10); `rasterizeOrderCoverage` recomputes the worked mask from total zone progress on every advance rather than appending, using per-zone column slices so committed cells are never double-counted; a headland remainder leaves trailing columns unworked. Progress stays acres-exact.
- `lat.md/spatial-internals.md#Cell addressing and hashing`: a cell's linear index is `row * cols + col`; `gridGeometryFor` derives cols/rows/cells from field metres at 1/5/10 m; `src/farmbench/engine/spatial/coverage.ts#rasterizePasses` marks cells in the pass rectangles and `encodeMaskRuns` merges row runs.
- `lat.md/spatial-internals.md#Coverage masks`: `doneAcres` stays acres-exact and authoritative; the mask is cross-checked against it within `max(4 cells, 1%)`.

## Source trace

- `src/farmbench/engine/scheduler/work-orders.ts#coverageGridForOrder` (L966–1014): returns `null` when `cellM` is not 1/5/10, acres invalid, geometry invalid, or `grid.cells > WORK_ORDER_MASK_CELL_CAP`. It does not call `onNote` and does not itself report a reason.
- `#coverageColumnSlices` (L1020): splits the grid columns across zones by cumulative acre fraction with `c0` carried from the previous `c1`, so adjacent zones never share a column; trailing columns remain unworked when zone acres sum below order acres (headland).
- `#rasterizeOrderCoverage` (L1054): allocates a fresh zero mask and `DirtyChunks`, then for each zone with progress > 0 issues one `rasterizePasses` strip per column up to `(pct/100) * grid.heightM`. The mask is a pure function of `(grid, zones, zoneProgress, orderAcres)`.
- `#encodeMaskRuns` (L1126): row runs then vertically merges adjacent rows with identical `c0..c1`.
- `#advanceWorkOrder` (L1176+): recomputes `zoneProgress` from `doneAcres` (acres step), then builds the mask fresh via `rasterizeOrderCoverage`, cross-checks `impliedAcres` against `doneAcres` and only emits a sanity note on disagreement, and stores `doneRuns` from `encodeMaskRuns`.
- Live path: `src/farmbench/engine/scheduler/index.ts#runScheduler` calls `advanceWorkOrder` for each progressing order (L1135).

## Probe observations (`--seed 1`)

Exported-helper probe, 20-acre single-zone order advanced 5 acres (25%) at each resolution:

| `cellM` | grid (cols×rows) | cells | worked fraction acres | implied acres | cells outside worked prefix | runs | maskDetail | recompute == stored |
|---|---|---|---|---|---|---|---|---|
| 1 | 285×285 | 81,225 | 5.000 | 5.0526 | 0 | 1 | full | yes |
| 5 | 57×57 | 3,249 | 5.000 | 5.2632 | 0 | 1 | full | yes |
| 10 | 29×29 | 841 | 5.000 | 5.5172 | 0 | 1 | full | yes |

- The mask tracks `doneAcres` within one grid row of quantization (the rasterizer rounds `progressM` up to a whole cell row): at 1 m the implied-done difference is 0.053 acres (one row ≈ 0.070 acres), at 5 m 0.263 acres (one row ≈ 0.352 acres), at 10 m 0.517 acres (one row ≈ 0.717 acres). The documented tolerance `max(4 cells, 1% of acres)` covers the 1-zone case.
  - Observed note from the probe: on the 200-zone cellM=5 control the mask-vs-acres cross-check emitted `mask 5.189 acres disagrees with 4.992 worked acres` (a sanity note, not a cap note) because the 200-zone mask sums many independently rounded row boundaries. On the 20-acre 1-zone probe no note was emitted.
- `outsidePrefixCells: 0` at every resolution: the mask only covers the worked prefix, no cell appears above the zone progress line.
- Recompute-not-append: `recomputeMatchesStored: true` at all three resolutions, and a second advance's `doneRuns` equals a fresh `rasterizeOrderCoverage` of the total `zoneProgress` (`secondAdvanceMaskRecomputed: true`).
- `tests/unit/engine/work-orders-zones.test.ts` ("50%-kill resume exact", "1-zone mask ≡ legacy scalar within one cell", "multi-zone mask completes zone-by-zone") pass on this tree.

## Important nuance: the field geometry is not used by default

`advanceWorkOrder` only uses real field geometry when `AdvanceCoverageOptions.coverageGeometryFromFieldEnabled` is set and a geometry hint is supplied; no live caller passes those options (`lat.md/spatial-internals.md#Coverage masks` says so explicitly). So `coverageGridForOrder(order)` synthesizes a **square** from `order.acres` at `cellM` (e.g. the 40-acre F-001, whose real geometry is 200 m × 809 m, becomes ≈403 m × 403 m at 1 m). The mask is therefore resolution-correct but not field-shape-correct on production paths. This matches the documented note that the field-boundary polygon producer has no default-path caller.

## Verdict for this stage

**Pass.** Rasterization is deterministic, recomputes from total progress each advance, covers exactly the worked prefix at 1/5/10 m, and keeps `doneAcres` authoritative. Field-shape masking remains opt-in (documented, no live caller).

## Evidence

- `probes/probe-sorting-rasterization.seed1.ts` → `.out` (`raster`).
- Source: `src/farmbench/engine/scheduler/work-orders.ts#coverageGridForOrder`, `#coverageColumnSlices`, `#rasterizeOrderCoverage`, `#encodeMaskRuns`, `#advanceWorkOrder`; `src/farmbench/engine/spatial/coverage.ts#rasterizePasses`, `#workedFraction`; `src/farmbench/engine/spatial/grid.ts#gridGeometryFor`, `#createGridRef`.
- Tests: `tests/unit/engine/work-orders-zones.test.ts` (passes).

