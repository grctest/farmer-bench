# 05 — Cell-cap boundary

## Question
Past `WORK_ORDER_MASK_CELL_CAP`, does the path silently return null?

## Documented intent
Docs: `coverageGridForOrder` returns null once cells exceed CELL_CAP, forcing the permille fast path.

## Source-verified trace
`coverageGridForOrder`:802-804 returns null with **no note**. The only cell-cap note is in `advanceWorkOrder`'s else branch (1031-1039), which recomputes cells from area/cellM and notes only if `cells > CELL_CAP` — so a null caused by `cols > MAX_COVERAGE_COLS` or a non-standard `cellM` produces no fallback note at all.

## Runtime probe
Not probed (no over-cap order submitted).

## Verdict
**PARTIAL (Medium):** the suspected silent null is real at the helper; the caller compensates for the cell-cap case but not for the other null reasons, and the two caps are distinguishable only by free-text reason.

## Finding and fix
Move note emission into `coverageGridForOrder` (or return a reason) so every null is logged with its trigger.

**Fix:** Medium
