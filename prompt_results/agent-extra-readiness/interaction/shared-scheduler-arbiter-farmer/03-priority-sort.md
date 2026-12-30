# 03 — Priority sort

## Scope

Trace `sortWorkOrders`; is the comparator truly ordering by priority, and is it the one the live scheduler calls?

## Contract

`lat.md/scheduler.md#Scheduling loop`: "Dispatch order comes from deterministic `sortWorkOrders` priority." `lat.md/scheduler.md#Work orders` says `sortWorkOrders` "fixes deterministic priority order".

## Source trace

`src/farmbench/engine/scheduler/work-orders.ts#sortWorkOrders` (line 1595):

1. Sorts the input by `compareWorkOrderUrgency`: `priority` descending, then absolute `dueDay` ascending (`null` = +∞), then `createdTick` ascending, then `id` lexicographic.
2. Groups the sorted list into priority buckets and emits them from highest to lowest priority.
3. Inside each priority bucket, round-robins across enterprises (`order.enterpriseId ?? order.fieldId`), preserving the urgency order within each enterprise's sub-queue.

Live caller chain (all current):

- `selectNextQueuedOrder` (work-orders.ts:1780) → `runScheduler` queued loop (`src/farmbench/engine/scheduler/index.ts:1256`)
- `runScheduler` active-order ordering (index.ts:745) and pause-resume loops (index.ts:1757, 1792, 1894)
- `sortPausedOrdersForResume` (`src/farmbench/engine/scheduler/carry-over.ts:517`) → `reorder_work_order` response and the night resume plan (`get_night_resume_plan`)

No zero-caller comparator was found.

## Evidence (`probe-verified`, seed 1)

Input: priority-9 `WO-HI` (F-001), plus priority-0 `WO-A1/A2` (F-001) and `WO-B1/B2` (H-001).

```
sort: WO-HI(p9,F-001) WO-A1(p0,F-001) WO-B1(p0,H-001) WO-A2(p0,F-001) WO-B2(p0,H-001)
```

Higher priority first; within priority 0 the two enterprises interleave.

## What works

- The comparator really orders by priority, deterministically, with stable tie-breaks.
- The live scheduler calls the same comparator through `selectNextQueuedOrder`, and the active loop uses it too.
- Equal-priority work is enterprise-round-robin, so an enterprise with a deep same-priority backlog cannot monopolise the head of its priority class.

## What is broken or missing

- **The round-robin bucket is `enterpriseId ?? fieldId`, not a real enterprise.** Because crop orders never receive an `enterpriseId` (`createWorkOrder`, work-orders.ts:639), each field is its own "enterprise" bucket. Cross-enterprise fairness between crop, livestock and apiary therefore works only when those producers stamp real ids (only `herd_work` does today).
- Priority has no aging inside `sortWorkOrders` itself: age only matters in `selectNextQueuedOrder` after the 40-tick starvation threshold. A pure-bucket sort with a continuous higher-priority feed would be strict priority (see [07-starvation-check.md](07-starvation-check.md)).
- Undated generic work orders (no `dueDay`) fall through to `createdTick`/`id`; there is no tool input to set `dueDay` on `start_work_order` (see findings F5).

## Fix

- Keep `sortWorkOrders` as the single comparator; make the enterprise bucket explicit by stamping `enterpriseId` at creation (see F3), or bucket by `domain` when `enterpriseId === fieldId`.
- Add a unit test that asserts the enterprise round-robin at different priorities (the existing `tests/unit/engine/p1-enterprise-arbitration.test.ts:87` asserts equal-priority interleaving; add a mixed-priority case if the intended contract changes).

Evidence class: `source-verified` + `probe-verified (seed 1)`.
