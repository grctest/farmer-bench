# Stage 2 — Sort

Question: is `sortWorkOrders` deterministic and priority-descending across enterprises?

## What works

- **source-verified** `work-orders.ts#sortWorkOrders` (:1553) first sorts with
  `compareWorkOrderUrgency` (priority desc, then `absoluteDueDay` asc, then `createdTick` asc,
  then `id` lexicographic), then re-buckets by priority descending and round-robins enterprises
  (`enterpriseId ?? fieldId`) so one enterprise cannot monopolize a priority band.
- **source-verified** the comparator is a total order because `id` is unique, so the result is
  independent of the input array order.
- **source-verified** live callers: `scheduler/index.ts:738` (active dispatch),
  `:1740,1775,1876` (queued passes) and `scheduler/carry-over.ts:497` (paused carry-over);
  `selectNextQueuedOrder` also calls it (:1725).
- **source-verified** starvation rotation: `selectNextQueuedOrder` promotes the longest-waiting
  order once it has waited `STARVATION_WAIT_TICKS` (40).

## Gaps

- The round-robin is per priority bucket, so a low-priority order can precede a high-priority
  one only via the starvation rule; that rule is not published in the observation.

## Fix

- Publish `starvationPromoted: boolean` on the queued view when the 40-tick rule wins.
