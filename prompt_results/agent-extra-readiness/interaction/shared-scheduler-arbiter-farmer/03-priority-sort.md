# Stage 3 - Priority sort

**Verdict:** WORKS
**Evidence:** source-verified; runtime-probed: none.

## What works

- `src/farmbench/engine/scheduler/work-orders.ts#sortWorkOrders`
  (work-orders.ts:1553-1597) first sorts by urgency:
  `compareWorkOrderUrgency` orders priority descending, then absolute due day,
  then `createdTick`, then id (work-orders.ts:1535-1551).
- It then round-robins orders *within each priority bucket* by
  `enterpriseId ?? fieldId` (work-orders.ts:1567-1595), so one enterprise cannot
  monopolize a bucket.
- It is the live comparator: scheduler/index.ts:738 (active sort), 1740, 1775,
  1876 (resume paths), and carry-over.ts:497 (paused rail).

## What is broken or missing

- Priority is caller-supplied at order creation with no clamp:
  `priority: input.priority ?? 0` (`CreateWorkOrderInput.priority`,
  work-orders.ts:544, 645). A tool (or agent-supplied argument, where a handler
  forwards it) can set an arbitrarily high value and dominate every bucket.
- The round-robin's enterprise order is first-appearance order from the
  urgency-sorted bucket, not queue age. A high-priority enterprise that keeps
  submitting is served first each round; only the 40-tick escape in selection
  addresses that.

## Fix

- Bound or normalize priority in `createWorkOrder` (for example to a small
  engine-defined enum per operation), and ignore caller priority in tool
  handlers except through an explicit, documented emergency override.
