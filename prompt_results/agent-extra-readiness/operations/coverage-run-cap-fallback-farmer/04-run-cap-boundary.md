# Stage 4 — Run-cap boundary

Question: at `WORK_ORDER_MASK_RUN_CAP` merged runs, is the permille fallback note logged?

## What works

- **source-verified** `WORK_ORDER_MASK_RUN_CAP = 512` (work-orders.ts:896). The check is
  `encoded.length > WORK_ORDER_MASK_RUN_CAP` (work-orders.ts:1276-1284), so exactly 512 runs
  stay a full mask and 513 triggers the fallback.
- **source-verified** on trigger: `noteMaskFallback(order.id, '<n> runs over cap', onNote)`,
  `doneRuns = permilleBandsForProgress(zones, zoneProgress)`, `maskDetail = 'run-cap'`.
- **source-verified** the live scheduler forwards the note as a `WORK_ORDER_MASK_FALLBACK`
  effect (scheduler/index.ts:1126-1138).
- **source-verified** `assertCoverageInvariants` rejects any persisted `doneRuns` longer than
  the cap (work-orders.ts:1470-1472), so the fallback is the only legal outcome past the cap.

## Gaps

- No test drives a real encoded mask past the cap; the committed run-cap tests either use an
  unsupported `cellM` or stamp `maskDetail` on the view (stage 8). The boundary is therefore
  proven by code inspection, not by execution.

## Fix

- Add a script probe with a wide multi-zone 1 m order that produces > 512 runs, asserting the note, `maskDetail: 'run-cap'` and permille `doneRuns`.
