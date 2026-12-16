# Stage 5 — Run cap

Question: past `WORK_ORDER_MASK_RUN_CAP` (512), does `onNote` receive `WORK_ORDER_MASK_FALLBACK_NOTE` and progress fall back to permille bands?

## What works

- **source-verified** `WORK_ORDER_MASK_RUN_CAP = 512` (work-orders.ts:896) and
  `WORK_ORDER_MASK_FALLBACK_NOTE` (:909) are the published constants.
- **source-verified** in `advanceWorkOrder`, when `encodeMaskRuns(grid, mask).length > WORK_ORDER_MASK_RUN_CAP`,
  `noteMaskFallback(order.id, '<n> runs over cap', onNote)` fires, `doneRuns` becomes
  `permilleBandsForProgress(zones, zoneProgress)` and `maskDetail = 'run-cap'`
  (work-orders.ts:1276-1284).
- **source-verified** `noteMaskFallback` calls `onNote?.('<note>: <orderId> (<reason>)')` (:917-923).
- **source-verified** the live scheduler passes an `onNote` sink that emits a
  `WORK_ORDER_MASK_FALLBACK` effect (scheduler/index.ts:1120-1138), so the note is no longer
  test-only (the adjacent comment records that history).
- **source-verified** `doneAcres`/`progressPct` are computed before the mask branch and do not
  depend on `doneRuns`, so acres math is unchanged by the fallback.

## Gaps

- `assertCoverageInvariants` rejects `doneRuns.length > WORK_ORDER_MASK_RUN_CAP`, so the fallback is mandatory rather than optional at the boundary; there is no test that pushes a real mask past 512 runs.

## Fix

- Add a unit test with a wide multi-zone order that encodes > 512 runs and assert the note, `maskDetail: 'run-cap'` and permille bands.
