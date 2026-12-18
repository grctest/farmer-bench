# Stage 3 — Priority sort

**Question:** is `sortWorkOrders` truly ordering by priority, is it the one the
live scheduler calls, and does it break ties fairly?

## Comparator (source-verified)

`src/farmbench/engine/scheduler/work-orders.ts#compareWorkOrderUrgency`
(lines 1541–1557) orders by:
1. priority descending (`right.priority - left.priority`),
2. absolute due day ascending (`absoluteDueDay`, missing = +∞),
3. `createdTick` ascending (older first),
4. `id` ascending (stable tie-break).

`src/farmbench/engine/scheduler/work-orders.ts#sortWorkOrders` (lines 1559–1603)
then re-buckets by priority and, **inside each priority bucket**, round-robins
across enterprises: it groups on `order.enterpriseId ?? order.fieldId`
(lines 1575–1586), builds cursors in first-seen order, and deals one order per
enterprise per pass (1587–1600). So equal-priority orders from different
enterprises interleave; a single enterprise cannot fill the whole bucket.

## Live callers (all confirmed, `src/` only)

| Caller | Site | Purpose |
|---|---|---|
| `index.ts#runScheduler` | `src/farmbench/engine/scheduler/index.ts:738–740` | Sorts active orders for the binding loop |
| `index.ts#runScheduler` → `resumeWeatherPausedOrders` | `index.ts:1734,1769,1871` | Sorts stale/weather/breakdown resumes |
| `index.ts#runScheduler` | `index.ts:1744` (via `selectNextQueuedOrder`) | Sorts queued orders for dispatch |
| `carry-over.ts#sortPausedOrdersForResume` | `src/farmbench/engine/scheduler/carry-over.ts:494–498` | Night paused-resume order (uses `sortWorkOrders` at 497) |
| `work-orders.ts#selectNextQueuedOrder` | `work-orders.ts:1744` | Same comparator by construction |

`lat.md/scheduler.md#Scheduling loop` says "Dispatch order comes from
deterministic `sortWorkOrders` priority" (line 63) — this is accurate for the
active loop and for selection, with the caveat in stage 5.

## What works

- The suspected seam in the prompt — "a strict priority comparator that
  ignores enterprise identity may starve late domains" — is **not present**.
  The comparator is enterprise-aware within a priority bucket and has a
  deterministic tie-break.
- Priority, due day, age and id are all engine-derived; the comparator does no
  I/O and cannot be nudged by tool arguments.
- Ties are broken fairly (due date, then age, then id).

## What is broken / missing

1. Priority buckets are still strictly ordered high-to-low, so enterprise
   round-robin only applies *within* a priority. A higher-priority class always
   takes the queue head; a lower-priority enterprise relies entirely on the
   starvation escape (stage 5).
2. The "enterprise" key is `enterpriseId ?? fieldId`, and no public tool sets
   `enterpriseId` (stage 1, F1), so in agent runs the fairness unit is the
   field, not a business enterprise.
3. `reorder_work_order` can set any safe-integer priority with no published
   clamp (`registry/scheduler.ts:562–580`, `carry-over.ts#reorderWorkOrder`),
   so a caller can place an order arbitrarily far above every other. Mitigated
   only by the starvation escape and by `recordPriorityOverride` telemetry
   (`carry-over.ts:856–863`), which counts overrides but does not surface them
   in the observation. See finding F3.

## Fix

- Clamp `reorderWorkOrder` to a published integer band (for example −10..10)
  and reject outside it, or derive effective priority from due day and keep
  overrides explicit and bounded.
- Publish `resumeTelemetry.priorityOverrides` in `WorkOrderObservation` so the
  agent can see that arbitration was manually skewed.
- If per-enterprise arbitration is intended, thread `enterpriseId` from tools
  (F1); otherwise rename the round-robin concept to "field" in the docs.
