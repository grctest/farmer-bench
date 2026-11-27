# Stage 2 — Plan intake

A whole-farm plan must convert intentions into real queued orders carrying a priority and enterprise identity.

## Intent (docs)

`lat.md/runner-scripts.md#Whole-farm planning and budgeting` describes the plan-to-queue flow; `lat.md/scheduler.md#Work orders` defines the order lifecycle.

## Source-verified

- Work orders are created through `createWorkOrder`-family helpers in `engine/scheduler/work-orders.ts` and registered through the tool layer; a queued order is a `WorkOrderState` with `status:'queued'`, `priority`, `dueDay`, `createdTick`, `enterpriseId?`, `fieldId`, `machineId?` — exactly the fields consumed by `sortWorkOrders` (`work-orders.ts:1216-1231`) and `selectNextQueuedOrder` (`:1405-1415`).
- The live scheduler filters `state.workOrders` by `status === 'queued'` (`scheduler/index.ts:1059-1061`) and by `status === 'active'` (`:666-668`). No separate plan-only queue exists; plan-driven orders become ordinary work orders.
- Priority bumps for overdue work are applied in the Night pass at `scheduler/index.ts:1972-1989`: `priority: carried.priority + 1`, capped by `OVERDUE_BUMP_CAP = 7` (`carry-over.ts:57`).

## Verdict

**Functional.** Plan intake is ordinary state mutation; every queued order carries the identity and priority the arbiter uses. The cap on overdue bumps is relevant to starvation (Stage 7).
