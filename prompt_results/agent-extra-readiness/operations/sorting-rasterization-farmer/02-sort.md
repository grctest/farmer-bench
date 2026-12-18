# Stage 2 — Sort

**Question:** drive `sortWorkOrders` on equal- and mixed-priority queues; is the order
deterministic (due day, then created tick, then id) and priority-descending across enterprises?

## Design intent

`lat.md/scheduler.md#Scheduling loop` states "Dispatch order comes from deterministic
`sortWorkOrders` priority" and that `selectNextQueuedOrder` chooses orders; `:172` of the same
doc notes preemption leaves resumable orders. `lat.md/scheduler.md#Work orders` names
`sortWorkOrders` as the deterministic priority-order helper.

## What works — source-verified

- **Total comparator.** `src/farmbench/engine/scheduler/work-orders.ts#compareWorkOrderUrgency`
  (:1541) orders by `priority` descending, then `absoluteDueDay` ascending (`null` → +∞), then
  `createdTick` ascending, then `id` lexicographic. Because `id` is unique per persisted
  high-water sequence (`allocateWorkOrderId`, cited in `scheduler.md#Work orders`), this is a
  strict total order independent of input array order.
- **Priority + enterprise interleave.** `work-orders.ts#sortWorkOrders` (:1559) first builds the
  comparator-sorted list, buckets by priority, then emits priority buckets in descending order
  (:1573). Inside a bucket it groups by `enterpriseId ?? fieldId` and round-robins one order per
  enterprise (:1575–1600). Result: every higher-priority order precedes every lower-priority one;
  within a band no single enterprise monopolises the head. The enterprise list is inserted in
  comparator order, so the round-robin is deterministic.
- **Starvation is live and bounded.** `work-orders.ts#STARVATION_WAIT_TICKS` = 40 (:1722);
  `selectNextQueuedOrder` (:1731) returns `longestWaitingQueued` once wait ≥ 40, otherwise
  `sortWorkOrders(queued)[0]` with a same-enterprise longest-wait tie-break. `queueWaitTicks`
  (:1691) and `longestWaitingQueued` (:1702) use id as the final tie-break, so no draw is
  nondeterministic.
- **Live callers (not test-only).**
  - `src/farmbench/engine/scheduler/index.ts:738` — active-order dispatch pass.
  - `index.ts:1734, :1769, :1871` — queued dispatch / resume passes.
  - `src/farmbench/engine/scheduler/carry-over.ts:497` — `sortPausedOrdersForResume` uses it for
    paused carry-over.
  - `selectNextQueuedOrder` itself calls it at `work-orders.ts:1744`.
  - Public barrels `src/farmbench/public/engine-operations.ts:201` and
    `src/farmbench/public/engine.ts:838` re-export `sortWorkOrders`, so a probe can import it
    without reaching into internal paths (no probe run — operator constraint).

## Gaps

- The per-priority enterprise round-robin reorders within a priority band away from the strict
  due/created/id comparator. That is deterministic but means "due day then created then id" only
  holds *within an enterprise*, not across the whole queue. The docs do not state this
  qualification explicitly.
- No `dispatchRank` is published to the agent (Stage 1 gap); `fairness` covers only the 40-tick
  starvation override.

## Fix

- Document the two-stage order in `lat.md/scheduler.md#Scheduling loop`: comparator order first,
  then per-priority enterprise round-robin; state that due/created/id is the tie-break within an
  enterprise bucket.
- Publish `dispatchRank` on the queued view (Stage 1 fix) so the agent need not re-derive it.
- No source change needed for determinism itself; the comparator and callers are live.

## Evidence

source-verified (symbols + live-caller chain: `scheduler/index.ts:738/1734/1769/1871` and
`carry-over.ts:497`). No fixed-seed probe run; runtime behavior not re-probed.
