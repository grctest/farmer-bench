# Stage 3 — Priority sort

## Question

Trace `sortWorkOrders`: is the comparator truly ordering by priority, and is it the one the live scheduler calls?

## Intended contract (docs)

`lat.md/scheduler.md#Work orders` says `sortWorkOrders` "fixes deterministic priority order"; `lat.md/scheduler.md#Scheduling loop` says the scheduler assigns qualified operators, honors daylight, and supports preemption.

## What works

- `src/farmbench/engine/scheduler/work-orders.ts#compareWorkOrderUrgency:1069-1085` orders by `priority` descending (1073-1075), then `dueDay` ascending (1076-1080), then `createdTick` ascending (1081-1083), then `id` as a stable final key (1084). `sortWorkOrders:1087-1131` is the published comparator.
- It **is** the live comparator. Live-caller chain: `src/farmbench/engine/scheduler/index.ts#runScheduler:303-305` sorts active orders with it; `#resumeWeatherPausedOrders:766-790,795-803,853-862` sorts paused orders with it; `src/farmbench/engine/scheduler/carry-over.ts#sortPausedOrdersForResume:235-239` uses it for resume ranking. It is re-exported publicly (`public/engine.ts:836`, `public/engine-operations.ts:200`).
- **Tie-break fairness is enterprise-aware, contrary to the prompt's suspected seam.** `sortWorkOrders:1101-1128` buckets by priority, then round-robins across enterprise ids within each bucket. `probe-units.ts` `samePriorityRoundRobin` for three enterprises A/B/C each with two orders returned `A1,B1,C1,A2,B2,C2` — no enterprise is pushed behind another at equal priority. `tieBreakDueThenCreated` returned `EARLY_DUE/B/p5/t9, LATE_DUE/A/p5/t0, NO_DUE/C/p5/t1`, confirming due-then-created ordering.
- `priorityOrder` probe returned `HIGH/B/p9, MID/C/p5, LOW/A/p1`, so priority dominates.

## What is broken or missing for an AI agent

- **The enterprise-aware tie-break is unreachable through the tool surface.** With enterprise id defaulting to field id and only one field at opening (`probe-live.ts` `fieldIds:["F-001"]`), every agent-created order shares one enterprise id, so the round-robin degenerates. `buy_land` for a second field in the probe failed `INSUFFICIENT_FUNDS`, so even field-derived multi-enterprise queues are not reachable from a fresh seed-1 opening through tools without first earning capital.
- **Priority is not settable at creation** (stage 1/2): `start_work_order` ignores `priority`; only the post-hoc `reorder_work_order` tool (`registry/scheduler.ts:369-409`) changes it. An agent that wants several enterprise orders pre-prioritized must create each, then call `reorder_work_order` per id — an N+1 round-trip pattern with no batch tool.
- **Cross-tier fairness does not exist.** `compareWorkOrderUrgency` places `priority` before all aging signals; there is no `queueWaitTicks` term in the comparator. `queueWaitTicks`/`longestWaitingQueued` (work-orders.ts:1197-1226) are used only by `selectNextQueuedOrder` *within* the top tier (stage 5).

## Fix

1. Forward `priority` and `enterpriseId` into work-order creation (stage 1 fix) and add a batched `prioritize_orders` tool that accepts `[{id, priority, enterpriseId, dueDay}]`.
2. If "no starvation" is a hard promise, add a bounded wait-age bump in `compareWorkOrderUrgency` keyed on `queueWaitTicks` (with the same `OVERDUE_BUMP_CAP` discipline as the night overdue pass) rather than relying solely on `dueDay`-gated overdue bumps.
3. Keep the enterprise round-robin; it is correct and should be covered by a test that uses tool-created (not synthetic) orders on two enterprise-tagged fields.

## Evidence citations

`src/farmbench/engine/scheduler/work-orders.ts#compareWorkOrderUrgency:1069-1085`, `#sortWorkOrders:1087-1131`, `#queueWaitTicks:1197-1205`, `#longestWaitingQueued:1208-1226`; `src/farmbench/engine/scheduler/index.ts#runScheduler:303-305`, `#resumeWeatherPausedOrders:766-790,795-803,853-862`; `src/farmbench/engine/scheduler/carry-over.ts#sortPausedOrdersForResume:235-239`; probe `probe-units.ts` fields `priorityOrder`, `samePriorityRoundRobin`, `tieBreakDueThenCreated`.
