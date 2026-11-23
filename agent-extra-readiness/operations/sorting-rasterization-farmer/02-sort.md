# Stage 2 — Sort

## Question

Does `sortWorkOrders` produce a deterministic, priority-descending order across enterprises, with a created-tick-then-id tie-break, and does that order reach dispatch?

## Intended contract (docs)

`lat.md/scheduler.md#Work orders:11` — `sortWorkOrders` "fixes deterministic priority order"; `#Scheduling loop:35` — `selectNextQueuedOrder` chooses orders and `preemptForHigherPriority` lets urgent work take resources. `lat.md/design-decisions.md#Hash order` — anything reaching a hash has a fixed order.

## What works

- Determinism holds at every level. `compareWorkOrderUrgency:1069-1085` is a total order on `(priority, dueDay, createdTick, id)`; `sortWorkOrders:1087-1131` buckets by priority and round-robins enterprises deterministically; enterprises are discovered in first-seen order of the already-sorted input (line 1104-1113).
- Priority descends across enterprises: probe `B_SORT_MIXED` = `E1-P5, E2-P5, E1-P0, E2-P0, E1-P0b` — both priority-5 orders precede all priority-0 orders, with fair per-enterprise alternation inside each class.
- Equal-priority, equal-due orders break by created tick then id: probe `B_SORT_EQUAL` = `C-EARLIERTICK(2), A-EARLYID(5), B-LATEID(5)`.
- The helper is live, not cosmetic: callers are `carry-over.ts:238` and `index.ts:303,766,795,853`; `selectNextQueuedOrder:1235-1250` (called at `index.ts:517`) uses its head to pick the next queued order for real dispatch, then rotates to the longest-waiting peer in the top priority/enterprise class.

## What is broken or missing for an AI agent

- The tie-break is **not** pure created-tick-then-id when `dueDay` is set: probe `B_SORT_DUE_VS_TICK` puts an order created at tick 9 with dueDay 10 ahead of one created at tick 1 with dueDay 300. The comparator's second key is `dueDay` (work-orders.ts:1076-1080).
- `selectNextQueuedOrder` then overrides the sorted head with `longestWaitingQueued:1208-1226` within the top priority/enterprise class, so final dispatch order can differ again from `sortWorkOrders` output.
- `lat.md/scheduler.md` documents none of dueDay precedence, enterprise round-robin, or longest-wait rotation (F7) — an agent reasoning from "created tick then id" can mispredict the next dispatch.

## Fix

No code change is needed: the behavior is deterministic and intentional (the JSDoc at 1228-1234 explicitly wants fair rotation). Document the full comparator and the fairness override in `lat.md/scheduler.md#Work orders` and in the two JSDoc blocks (F7).

## Evidence citations

`lat.md/scheduler.md#Work orders:11`, `#Scheduling loop:35`, `lat.md/design-decisions.md#Hash order`; `src/farmbench/engine/scheduler/work-orders.ts#compareWorkOrderUrgency:1069-1085`, `#sortWorkOrders:1087-1131`, `#selectNextQueuedOrder:1235-1250`, `#longestWaitingQueued:1208-1226`; live callers `src/farmbench/engine/scheduler/index.ts:303,517,766,795,853`, `carry-over.ts:238`; probes `B_SORT_EQUAL`, `B_SORT_DUE_VS_TICK`, `B_SORT_MIXED`. Finding F7.
