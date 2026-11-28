# 05 — Cell-cap boundary

## Question
Past `WORK_ORDER_MASK_CELL_CAP`, does the path silently return null?

## Documented intent
`lat.md/scheduler.md:21`: `coverageGridForOrder` returns null once cells exceed the cap, forcing the permille fast path.

## Source-verified trace
`src/farmbench/engine/scheduler/work-orders.ts#coverageGridForOrder:802-804` returns `null` with **no note** for `cells > 100_000` or `cols > MAX_COVERAGE_COLS` (and for non-standard `cellM` at `:796`). **Partial fix in current code:** the caller `advanceWorkOrder` now emits a fallback note in its else branch when `cells > WORK_ORDER_MASK_CELL_CAP` (`:1036-1037`), so the cells-over-cap case is no longer silent. The `cols > MAX_COVERAGE_COLS` and non-standard-`cellM` nulls still produce no note, so the suspected silent seam is only partially closed.

## Verdict
**PARTIAL (Medium).** The two caps are distinguishable only by free-text reason, and two null reasons still have no fallback note.

## Fix
Move note emission into `coverageGridForOrder` (or return a `{grid, reason}` object) so every null carries its trigger; surface `capTrigger` as a structured field.

**Evidence:** source-verified (`work-orders.ts#coverageGridForOrder:792-805`, `#advanceWorkOrder:1031-1039`, `#noteMaskFallback:776-782`). No over-cap probe was run.
