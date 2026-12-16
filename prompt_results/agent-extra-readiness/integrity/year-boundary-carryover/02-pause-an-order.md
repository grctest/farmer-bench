# Stage 2 — Pause an order

Question: pause a work order before day 365 so its TTL starts accumulating.

## What works

- `src/farmbench/engine/scheduler/work-orders.ts#pauseWorkOrder` persists `pausedDay` and `pausedYearIndex: yearIndex` (line ~832), so the pause is dated on the absolute calendar (source-verified).
- Resume and cancel paths clear both fields (lines ~661, 771, 860).
- The `pause_work_order` tool routes through the scheduler domain and returns the updated order.

## What is broken or missing

- Legacy or hand-restored orders may carry `pausedDay` without `pausedYearIndex`; `pausedDays` then falls back to same-crop-year subtraction (F1).

## Evidence

- Source-verified: `work-orders.ts` lines 640–870.
