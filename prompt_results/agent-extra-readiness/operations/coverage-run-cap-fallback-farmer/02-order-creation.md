# Stage 2 — Order creation

Question: does a coverage work order initialize a bounded cell grid?

## What works

- **source-verified** `createWorkOrder` validates acres > 0, created tick, due day, operation
  membership and domain (`work-orders.ts:585-720`), and accepts `zones`, `zoneId`/`zoneAcres`
  and `cellM`.
- **source-verified** `coverageGridForOrder` (work-orders.ts:930-980) accepts only `cellM` 1, 5
  or 10 and returns `null` when the synthesized grid exceeds `WORK_ORDER_MASK_CELL_CAP`, so the
  mask allocation is bounded by construction.
- **source-verified** zone acreage is validated elsewhere (`field-zones.ts#assertFieldZones`),
  and the order's coverage is optional until the first advance.

## Gaps

- An order can be created with an arbitrary large `acres` and `cellM: 1`; the cap then silently
  downgrades coverage at the first advance instead of being reported at creation. The agent only
  learns after working.

## Fix

- At creation (or activation), call `coverageGridForOrder` and return a `COVERAGE_SIMPLIFIED` advisory with `reason: 'cell-cap'` so the degradation is known before hours are spent.
