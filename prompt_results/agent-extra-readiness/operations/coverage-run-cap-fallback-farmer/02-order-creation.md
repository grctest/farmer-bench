# 02 — Order creation

## Question
Does a coverage work order initialize a bounded cell grid?

## Documented intent
Docs: `coverageGridForOrder` synthesizes a square grid at cellM 1/5/10 bounded by CELL_CAP and MAX_COVERAGE_COLS.

## Source-verified trace
`work-orders.ts#coverageGridForOrder`:792-805 validates cellM/acres, `createGridRef`, then rejects `grid.cells > 100_000` or `grid.cols > 100_000` by returning null. Live caller `advanceWorkOrder`:1004.

## Runtime probe
Not probed (no large order submitted).

## Verdict
**WORKS** — bounded grid is created or the path falls back.

## Finding and fix
No defect; see 05 for the silent-null seam.

**Fix:**
