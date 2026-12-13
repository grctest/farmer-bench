# Stage 2 - Sort

Is `sortWorkOrders` deterministic (tie-break by created tick then id) and priority-descending across enterprises?

## What works

`sortWorkOrders` (`src/farmbench/engine/scheduler/work-orders.ts:1512-1556`) sorts by `compareWorkOrderUrgency` (`:1494-1510`): priority **descending**, then absolute due day ascending (`Number.POSITIVE_INFINITY` when undated), then `createdTick` ascending, then `id` by code units. It then buckets by priority (descending) and round-robins enterprises inside each bucket, preserving each enterprise's queue order (`:1516-1554`). Every collection it iterates is an array built in deterministic order, so the result is a pure function of the order list.

Live callers:
- Active dispatch: `src/farmbench/engine/scheduler/index.ts:764` (`const active = sortWorkOrders(...)`).
- Resume paths: `:1648`, `:1683`, `:1786`.
- Queue selection: `selectNextQueuedOrder` -> `sortWorkOrders(queued)[0]` (`work-orders.ts:1689-1711`).
- Paused resume ranking: `sortPausedOrdersForResume` (`src/farmbench/engine/scheduler/carry-over.ts:507-512`).
- Preemption candidate sort: `preemptQueuedOrder` (`src/farmbench/engine/scheduler/index.ts:1577-1590`).

Deterministic tie-breaks are therefore not just published but exercised on every dispatch pass.

## What is broken or missing

- No defect in determinism. Two design notes: (a) `absoluteDueDay` treats a missing `dueYearIndex` as crop year 0 (`:1571-1574`), so an order dated only by `dueDay` sorts as if it were overdue from year 0 - it is anchored to the current year only at the first Night it is observed overdue (`src/farmbench/engine/scheduler/index.ts:2315-2330`); (b) `selectNextQueuedOrder`'s starvation override uses `currentTick - createdTick` (`work-orders.ts:1648-1657,1689-1711`), i.e. order age, not time spent queued, so an old order that was paused/resumed can jump the priority queue after 40 ticks.

## How to fix

- Anchor `dueYearIndex` at creation when a due day is supplied inside the current year, or make `absoluteDueDay` take the current year explicitly in the sort comparator.
- Track `queuedSinceTick` on the order and use it for the starvation override.

## Evidence

- `src/farmbench/engine/scheduler/work-orders.ts:1494-1556,1648-1711`; `src/farmbench/engine/scheduler/index.ts:764,1577-1590,1648,1683,1786,2315-2330`; `src/farmbench/engine/scheduler/carry-over.ts:507-512`.
- `lat.md/scheduler.md#Scheduling loop`.
- Runtime: not re-probed (the requested `bun` probe of `sortWorkOrders` was not run under the batch rules).
