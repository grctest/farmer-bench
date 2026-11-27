# Stage 5 — Queue selection

Question: does `selectNextQueuedOrder` pick the next eligible order instead of skipping one that qualifies?

## Live caller chain [source-verified]

`src/farmbench/engine/scheduler/work-orders.ts#selectNextQueuedOrder:1401-1416` filters `status === 'queued'`, takes `sortWorkOrders(queued)[0]`, restricts the tie class to equal `priority` and equal `(enterpriseId ?? fieldId)`, then returns `longestWaitingQueued(topPriority, currentTick) ?? head`. `longestWaitingQueued` (`work-orders.ts:1374-1392`) uses `queueWaitTicks = currentTick - createdTick` (`:1363-1371`) and an id tie-break, so equal-priority work rotates by wait rather than by due date.

Its production caller is `src/farmbench/engine/scheduler/index.ts:1064`, inside `runScheduler`'s `while (pendingQueued.length > 0)` loop (`:1063-1068`). Each selected id is removed from the **local** `pendingQueued` list only; the order's persisted status stays `queued` when resources are short (`index.ts:1180-1200`) or the field is blocked (`:1070-1076`). No persisted eligible order is skipped or cancelled by the selector.

## What works / what is missing

Selection is deterministic, wait-fair within a priority/field class, and does not advance past an eligible order. A blocked order is retried on the next tick because dispatch reads `state.workOrders` again. There is no unbounded loop: removing the selected id from the local list guarantees progress even when no resource can bind it.

The remaining limitation is visibility: an agent sees a `CAPACITY_SHORTFALL` notice with `enablingTool: 'hire_contractor'` (`index.ts:1188-1199`) but no explicit "queue position" or "why this order was chosen before yours" readout. That is an observability gap, not a correctness defect.

## Fix

Add `queuePosition` and `queueReason` to the work-order view, derived from the same `sortWorkOrders`/`queueWaitTicks` authorities, so an agent can verify the next-eligible choice. No selector logic change is needed.
