# Stage 5 — Cell-cap boundary

Question: past `WORK_ORDER_MASK_CELL_CAP`, does the path silently return null?

## What works

- **source-verified** `WORK_ORDER_MASK_CELL_CAP = 100_000` (work-orders.ts:896-899).
  `coverageGridForOrder` returns `null` when `grid.cells > cap` (work-orders.ts:977-979) — with
  no note of its own, exactly as the prompt suspects.
- **source-verified** the advance path re-derives the reason when the grid is `null` and logs
  `noteMaskFallback('<n> cells over cap')`, setting `maskDetail = 'cell-cap'`
  (work-orders.ts:1286-1299), so the *advance* path is not silent.
- **committed-artifact** `tests/unit/engine/work-orders-zones.test.ts:680-730` proves it: a
  40-acre 1 m order returns a null grid, advances with a note, keeps permille bands,
  `maskDetail: 'cell-cap'` and `mapState: 'unavailable'`, with `doneAcres` still exact.

## Gaps

- The silent `null` remains for every direct caller of `coverageGridForOrder` other than
  `advanceWorkOrder` (e.g. the coverage view/geometry helpers), which cannot distinguish a cap from bad geometry.

## Fix

- Return `{ ok: false, reason }` or export a `coverageGridRefusalReason(order, geometry)` helper.
