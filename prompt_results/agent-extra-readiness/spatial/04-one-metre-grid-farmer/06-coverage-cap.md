# Stage 6 — Coverage cap

Question: pushing a pass past `WORK_ORDER_MASK_CELL_CAP`, does coverage return null with a logged fallback rather than silently claiming full cover?

## What works

- **source-verified** `coverageGridForOrder` returns `null` when `grid.cells > 100_000`
  (`work-orders.ts:930-980`), and `advanceWorkOrder` then logs `noteMaskFallback('<n> cells over cap')`
  and persists `maskDetail: 'cell-cap'` with permille-band `doneRuns`
  (`:1286-1299`); `doneAcres` stays acres-exact.
- **committed-artifact** `tests/unit/engine/work-orders-zones.test.ts:680-730` proves the 40-acre
  1 m case: null grid, note, permille bands, `maskDetail: 'cell-cap'`, exact acres, invariants held.
- **source-verified** `assertCoverageInvariants` rejects any persisted run set above the cell cap
  (`:1449-1520`), so a full-cover claim above the cap is impossible.

## Gaps

- At 1 m the cap binds at ~24.7 acres (100000 m²), so most real fields never get a true 1 m coverage mask even though the 1 m grid exists. The degradation is by design but means "1 m grid truth" and "1 m coverage" are different guarantees.
- `coverageGridForOrder` is silent for direct callers (see the coverage-run-cap audit).

## Fix

- Publish the cap and the current field's status at order creation (advisory before hours are spent) and raise/encode sparsely if 1 m coverage is expected for larger fields.
