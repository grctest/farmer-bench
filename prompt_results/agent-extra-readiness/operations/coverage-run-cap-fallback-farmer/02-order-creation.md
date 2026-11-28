# 02 — Order creation

## Question
Does a coverage work order initialize a bounded cell grid?

## Documented intent
`lat.md/scheduler.md:21`: `coverageGridForOrder` synthesizes a square grid at cellM 1/5/10 bounded by the cell/col caps.

## Source-verified trace
`src/farmbench/engine/scheduler/work-orders.ts#coverageGridForOrder:792-805` validates `cellM ∈ {1,5,10}` and positive finite acres, calls `createGridRef`, then returns `null` when `grid.cells > WORK_ORDER_MASK_CELL_CAP` or `grid.cols > MAX_COVERAGE_COLS`. Live caller `advanceWorkOrder:1004`; the null path selects the permille-band fast path (`:1031-1039`).

## Verdict
**WORKS** — bounded grid is created or the path falls back. The silent-null aspect is recorded in `05-cell-cap-boundary.md`.

## Fix
None here.

**Evidence:** source-verified (`work-orders.ts#coverageGridForOrder:792-805`, live caller `#advanceWorkOrder:1004`). No large-order probe was run.
