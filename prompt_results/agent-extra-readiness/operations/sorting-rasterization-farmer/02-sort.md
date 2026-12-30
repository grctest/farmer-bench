# 02 — Deterministic sort

## Question

Drive `sortWorkOrders` on equal- and mixed-priority queues: is the order deterministic (tie-break by due day, then created tick, then id) and priority-descending across enterprises?

## Contract in the docs

- `lat.md/scheduler.md#Scheduling loop`: "Dispatch order comes from deterministic `sortWorkOrders` priority."
- `lat.md/scheduler.md#Work orders`: "`sortWorkOrders` fixes deterministic priority order."
- The scheduler README (`src/farmbench/engine/scheduler/README.md`) states the queue policy: agent `priority`, then creation tick (oldest first), then order id; equal-priority rotation picks the longest-waiting order first.

## Source trace

`src/farmbench/engine/scheduler/work-orders.ts#sortWorkOrders` (L1595) sorts in three layers:

1. `compareWorkOrderUrgency` (L1561): priority descending → `absoluteDueDay` ascending (`null` last) → `createdTick` ascending → `id` ascending (code units).
2. It buckets that sorted list by `priority`.
3. For each priority from highest to lowest, it round-robins the bucket's orders across `enterpriseId ?? fieldId` in first-appearance order, keeping each enterprise's urgency order.

Live callers (all in the scheduler pass / carry-over):

- `src/farmbench/engine/scheduler/index.ts#runScheduler` line 745: orders `active` orders are walked in sorted order (`const active = sortWorkOrders(...)`).
- `src/farmbench/engine/scheduler/index.ts#resumeWeatherPausedOrders` lines 1757, 1792, 1894: weather/zone-blocked resume sets are walked in sorted order.
- `src/farmbench/engine/scheduler/index.ts#selectNextQueuedOrder` (L1767) calls `sortWorkOrders(queued)[0]` to pick the head of the queued set.
- `src/farmbench/engine/scheduler/carry-over.ts#sortPausedOrdersForResume` (L514) sorts paused orders.
- Also exported from `src/farmbench/public/engine.ts` and `src/farmbench/public/engine-operations.ts`, listed in `api-manifest.json`.

## Probe observations (`--seed 1`, exported helpers)

Mixed priority, two enterprises, mixed due dates:

- Input ids `[WO-2, WO-1, WO-3, WO-4, WO-5]` → result `[WO-3, WO-1, WO-2, WO-4, WO-5]`.
  - Priorities: `WO-3/WO-1/WO-2/WO-4` are 5, `WO-5` is 1 → priority descending holds.
  - Due-day first: `WO-3` (due 5) precedes `WO-1`/`WO-2` (due 10) precede `WO-4` (`null`).
  - Due-day tie `WO-1`/`WO-2`: same createdTick 0 → id ascending (`WO-1` < `WO-2`).
  - Enterprise round-robin: `WO-3` (e1) first appearance → enterprises `[e1, e2]`; bucket e1 `[WO-3, WO-2]`, e2 `[WO-1, WO-4]` → interleaved `WO-3, WO-1, WO-2, WO-4`.
- Same result when the input array is reversed → deterministic and input-order independent.
- Tie-break on same priority / enterprise: `[WO-13 (due 10), WO-11 (created 0), WO-10 (created 1), WO-12 (created 1)]` → `[WO-13, WO-11, WO-10, WO-12]` (due, then createdTick, then id).
- Life dispatch probe (engine-level `runScheduler`, capacity `{crew:1, machines:1, trucks:0}`): queued priorities 1/5/9 → only `WO-Q-HIGH` (priority 9) becomes active; priority 1/5 stay queued.

## Nuance: the dispatcher does not strictly use the sorted head's due day

`src/farmbench/engine/scheduler/work-orders.ts#selectNextQueuedOrder` takes `sortWorkOrders(queued)[0]` to find its `(priority, enterprise)`, then re-selects `longestWaitingQueued` among queued orders with that same priority and enterprise — i.e. the earliest `createdTick`, ignoring `dueDay`. The probe confirms: at tick 0 the sorted head was `WO-3` (due 5, created 5) but `selectNextQueuedOrder` returned `WO-2` (due 10, created 0). This is codified by `tests/unit/engine/queue-discipline.test.ts` ("live dispatch uses the fairness selector within the top priority class"), so it is intentional fairness rather than a bug, but the `lat.md/scheduler.md#Scheduling loop` sentence ("Dispatch order comes from deterministic `sortWorkOrders` priority") omits the per-enterprise due-day override.

## Human-authorship seam: what an agent can and cannot set

- `start_work_order` rejects `priority` with `VALIDATION_ERROR` ("must NOT have additional properties") even though `priority` appears in the generated fallback vocabulary (`src/farmbench/tools/input-schema-fallbacks.json`). An agent must make a second call to `reorder_work_order` (`src/farmbench/tools/registry/scheduler.ts#reorder_work_order`, takes `workOrderId` + integer `priority`).
- `start_work_order` accepts `dueDay` but `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder` never passes it to `createWorkOrder` (the `createWorkOrder` call at L1311 omits `dueDay`), and the response carries `dueDay: null` with no `ignoredArgs` echo. Crop work orders therefore always have `dueDay: null`; only herd-work orders (`src/farmbench/engine/herd-work.ts`, `dueDay: session.scheduledDay`) ever carry a due day. So the due-day tie-break is real in the comparator but unreachable for field work through the public tool surface.

## Verdict for this stage

**Pass for the helper contract; partial for the agent surface.** `sortWorkOrders` is deterministic, priority-descending across enterprises, and tie-broken by due day → created tick → id, and it is live in the scheduler pass. Two agent-facing gaps remain: priorities need a second `reorder_work_order` call, and `dueDay` cannot be set on a field work order (accepted then dropped).

## Evidence

- `probes/probe-sorting-rasterization.seed1.ts` → `.out` (`sort`, `sortTieBreaks`, `selectNext`).
- `probes/probe-dispatcher.seed1.ts` → `.out` (`liveSortDispatch`, `startWorkOrderPriorityArg`, `startWorkOrderDueDayArg`).
- Source: `src/farmbench/engine/scheduler/work-orders.ts#sortWorkOrders`, `#compareWorkOrderUrgency`, `#selectNextQueuedOrder`; `src/farmbench/engine/scheduler/index.ts#runScheduler`, `#resumeWeatherPausedOrders`; `src/farmbench/engine/scheduler/carry-over.ts#sortPausedOrdersForResume`; `src/farmbench/tools/registry/scheduler.ts#reorder_work_order`; `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder`.
- Tests: `tests/unit/engine/queue-discipline.test.ts`, `tests/unit/engine/work-order-lifecycle-property.test.ts` (50 tests across 4 files pass on this tree).

