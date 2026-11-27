# 01 — Orientation

## Question
Does the agent see the coverage-encoding and cell-addressing contracts before creating orders?

## Documented intent
Docs: `lat.md/scheduler.md#Coverage encoding and zone commits`; `lat.md/spatial-internals.md#Cell addressing and hashing`.

## Source-verified trace
Published constants `WORK_ORDER_MASK_RUN_CAP`/`CELL_CAP`/`FALLBACK_NOTE` and `MAX_COVERAGE_COLS` (`work-orders.ts`:762-768); geometry authority `gridGeometryFor`/`cellRngIndex` (`spatial/grid.ts`). Tool schemas for coverage orders are in `tools/input-schema-fallbacks.*`.

## Runtime probe
Not probed.

## Verdict
**PARTIAL:** constants are in source and docs; no agent-facing read of current run/cell counts or which cap applies was found.

## Finding and fix
Expose `coverageEncoding` (cellM, cells, runs, cap state) in the order/status view.

**Fix:** Low
