# Stage 5 — Selection

**Question:** does `selectNextQueuedOrder` pick by the same comparator, and does
it account for the enterprise that submitted the order so low-priority domains
are not starved?

## Function (`work-orders.ts:1731–1753`)

1. Filter `status === 'queued'`; return `null` if empty.
2. `oldest = longestWaitingQueued(queued, currentTick)`; if its
   `queueWaitTicks >= STARVATION_WAIT_TICKS`, return it immediately.
3. Otherwise `head = sortWorkOrders(queued)[0]` (same comparator as stage 3).
4. Build `topPriority` = orders with `head.priority` **and the same
   `(enterpriseId ?? fieldId)` as head**; return
   `longestWaitingQueued(topPriority, currentTick) ?? head`.

`STARVATION_WAIT_TICKS = 40` (`work-orders.ts:1722`), with the rationale at
1724–1730: "Strict priority wins until a queued order has waited 40 ticks,
then the longest-waiting order anywhere in the queue dispatches first so a
continuously fed higher priority class cannot starve an enterprise."

**Live caller:** `src/farmbench/engine/scheduler/index.ts#runScheduler` at
line 1241, in the `while (pendingQueued.length > 0)` loop (1240–1509). Each
selected order is removed from `pendingQueued`, then either dispatched
(`reserveWorkOrder` → `activateWorkOrder` at 1416–1417) or left queued with a
`CAPACITY_SHORTFALL` notice (1386–1402).

## What works

- Same comparator: step 3 calls `sortWorkOrders` exactly.
- Enterprise-aware: step 4 filters on `(enterpriseId ?? fieldId)`.
- Aging-aware: steps 2 and 4 use `queueWaitTicks`/`longestWaitingQueued`,
  the same clock math the observation publishes (stage 1).
- A true starvation escape exists: after 40 ticks the oldest queued order wins
  regardless of priority, so a continuously fed high-priority class cannot
  starve a low-priority enterprise forever. This is the strongest evidence
  that the prompt's suspected starvation seam is resolved.

## What is broken / missing

**The comparator's enterprise round-robin is collapsed by the selector.**
`sortWorkOrders` deliberately interleaves enterprises inside a priority bucket
(stage 3, lines 1575–1600), but `selectNextQueuedOrder` keeps only `[0]` and
then restricts candidates to the *head's* enterprise (1744–1752). Across the
`while` loop, `sortWorkOrders` is recomputed after each removal; the head's
enterprise remains first in first-seen order, so all of that enterprise's
same-priority orders are drained before another enterprise at the same
priority is considered — unless the 40-tick escape fires. Live chain:
`index.ts#runScheduler (1241) → work-orders.ts#selectNextQueuedOrder (1744) → sortWorkOrders (1559)`.
This is a functional gap between `lat.md/scheduler.md`'s "dispatch order comes
from deterministic sortWorkOrders priority" and the observed selection order.

Secondary issues:
- With typical slot counts of 1–2 (`capacity.ts#availableSlotsFor`,
  `index.ts:1264–1271`), only one or two queued orders actually bind per tick;
  the rest hit `CAPACITY_SHORTFALL` and stay queued. Per-enterprise progress is
  therefore gated by capacity, not by fairness logic alone.
- The escape threshold is 40 **ticks** = 10 crop-year days (four phases/day).
  No priority-adjusted aging or due-day-sensitive threshold exists. See F5.

## Fix

1. Preserve round-robin across successive selections: pass the already-sorted
   array into the loop and consume it in order, or track a per-enterprise
   cursor in `runScheduler` so each same-priority enterprise gets a slot before
   any enterprise gets a second.
2. Expose the selected order and why it won (priority / starvation escape /
   same-enterprise-age) as an effect or observation field, so an agent can
   verify that arbitration is live.
3. Consider lowering/adjusting `STARVATION_WAIT_TICKS` for dated orders whose
   due day is near, and document the 10-day bound in
   `lat.md/scheduler.md#Scheduling loop`.
