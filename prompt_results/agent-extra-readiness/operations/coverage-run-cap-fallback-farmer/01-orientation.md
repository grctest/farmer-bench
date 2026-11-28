# 01 — Orientation

## Question
Does the agent see the coverage-encoding and cell-addressing contracts before creating orders?

## Documented intent
`lat.md/scheduler.md#Coverage encoding and zone commits` and `lat.md/spatial-internals.md#Cell addressing and hashing`: RLE runs, bounded cells and permille fallback.

## Source-verified trace
`src/farmbench/engine/scheduler/work-orders.ts#WORK_ORDER_MASK_RUN_CAP:764 = 512`, `#WORK_ORDER_MASK_CELL_CAP:762 = 100_000`, `#MAX_COVERAGE_COLS:766 = 100_000`, `#WORK_ORDER_MASK_FALLBACK_NOTE:768-769` (committed constants). Geometry authority is `src/farmbench/engine/spatial/grid.ts#createGridRef`/`#encodeMaskRuns`. Tool argument keys for coverage orders come from `src/farmbench/tools/input-schema-fallbacks.ts#toolArgSchema` (`zones`, `zoneIds`, `zoneAcres`, `cellM`). No agent-facing read reports current run/cell counts or which cap applies (grep of `observe.ts` and `registry*`: no `coverageEncoding`).

## Verdict
**PARTIAL (Low).** Constants are published in source/docs; no live readout of encoding state.

## Fix
Expose `coverageEncoding` (cellM, cells, runs, cap state) in the work-order/status view.

**Evidence:** source-verified (`work-orders.ts:762-769`, `input-schema-fallbacks.ts#toolArgSchema`, `observe.ts#buildObservation`).
