# Stage 4 - Rasterization

Does `rasterizeOrderCoverage` at `cellM` 1/5/10 cover exactly the worked prefix and recompute rather than append on each advance?

## What works

- `coverageGridForOrder` (`src/farmbench/engine/scheduler/work-orders.ts:928-974`) accepts only `cellM` 1/5/10, synthesizes a square grid from `order.acres` (or real geometry when supplied), and returns `null` when `grid.cells > WORK_ORDER_MASK_CELL_CAP` (`:969-973`).
- `rasterizeOrderCoverage` (`:990-1030`) allocates a fresh `Float32Array(grid.cells)` and a fresh `DirtyChunks` on every call - it recomputes, never appends. Per zone it takes a column slice (`coverageColumnSlices`, `:980-988`) and marks the south-to-north worked prefix up to `progressM = pct/100 * heightM` (`:997-1023`). Adjacent zone slices share boundaries (`c0 = previous c1`), so a cell is never assigned to two zones.
- `advanceWorkOrder` consumes it at `:1242-1285` and derives `doneRuns` from the encoded mask (`encodeMaskRuns`, `:1065-1108`), keeping `doneAcres`/`zoneProgress` acres-exact (`progressPct = doneAcres/acres*100`, `:1300`).
- `commitZone` is idempotent (`:1367-1384`), so replay cannot inflate progress.
- The cell-mask path is a function of total progress only: given the same `zoneProgress` and `acres`, the mask is identical, which is what makes pause/resume idempotent.

## What is broken or missing

- **`FB-05-02` (Low): `cellM = 1` triggers the cell cap for orders above ~24.71 acres.** 100,000 cells at 1 m = 100,000 m² = 24.71 acres (ACRES_TO_SQM = 4046.8564224). Standard fields are tens to hundreds of acres, so at the highest resolution the true mask path is unavailable and the order falls back to permille bands (with a note). At 5 m the threshold is ~617.8 acres and at 10 m ~2,471 acres, so only 1 m is affected. The prompt's expectation that "`cellM = 1` alone does not trigger fallback" is therefore false above the threshold; the cap is documented, but the highest-resolution path is effectively dead for typical fields.
- The mask-vs-acres disagreement check (`:1267-1278`) only emits a note; it never corrects or rejects, so a badly mismatched rasterization would be advisory (acres math stays authoritative, which is the documented intent).
- With real geometry supplied (`coverageGeometryFromFieldEnabled`), `grid.cells` can exceed `area/cellM²` due to rounding, while the null-path note recomputes cells from area (`:1286-1298`) - the logged reason can understate the true count.

## How to fix

- Scale the cell cap with resolution (e.g. allow 1 m up to a fixed memory budget), make it run-configurable, or document the 24.71-acre threshold in `lat.md/scheduler.md#Coverage and zones`.
- Log the grid's actual `cells`/`cols` when the grid is null instead of re-deriving from area.

## Evidence

- `src/farmbench/engine/scheduler/work-orders.ts:928-1030,1065-1108,1242-1300,1367-1384`; cap `WORK_ORDER_MASK_CELL_CAP` (`:888`).
- `lat.md/scheduler.md#Coverage and zones`.
- Runtime: not re-probed (no probe script run).
