# Stage 6 — Cell cap

Question: past `WORK_ORDER_MASK_CELL_CAP` (100000), does `coverageGridForOrder` return `null` while the advance path logs a cell-count reason?

## What works

- **source-verified** `coverageGridForOrder` (work-orders.ts:930-980) returns `null` when
  `grid.cells > WORK_ORDER_MASK_CELL_CAP` (:100000, :896), and also for unsupported `cellM`,
  non-positive acres or invalid geometry.
- **source-verified** the advance path distinguishes the reasons when the grid is `null`
  (work-orders.ts:1286-1299): unsupported `cellM` → `unsupported-resolution`; computed
  `areaSqM / cellM^2 > cap` → `noteMaskFallback('<n> cells over cap')` and `maskDetail = 'cell-cap'`.
- **source-verified** the 1 m boundary is ~24.7 acres (100000 m² / 4046.86 m² per acre), so
  larger fields fall back; the doc's figure matches the arithmetic.
- **source-verified** `assertCoverageInvariants` also caps per-run and total cells at 100000,
  so a too-large mask could not be persisted anyway.

## Gaps

- `coverageGridForOrder` itself is silent: a direct caller gets `null` with no reason code, and only `advanceWorkOrder` re-derives the reason. Other callers (e.g. the coverage tool view) cannot tell cap from bad geometry.

## Fix

- Return a discriminated result `{ grid: GridRef; ok: true } | { ok: false; reason: 'cell-cap'|'unsupported-resolution'|'invalid-geometry' }`, or export a `coverageGridRefusalReason(order, geometry)` helper used by both paths.
