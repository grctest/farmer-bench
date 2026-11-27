# Stage 6 — Terminal rebinding

## Question

Can a done/cancelled order be rebound to a new field or operation?

## Intended contract (docs)

The audit lens is that terminal orders cannot be rebound. `lat.md/scheduler.md#Work orders` (line 9) freezes "operation, field or zone, progress, status, and resume conditions" into the record; `work-orders.ts#createWorkOrder:345-419` builds the geometry once, and `#completeWorkOrder:1055-1067` finalizes status. No documented tool rebinds an existing order's field or operation.

## What works

- **No tool exposes rebinding.** Across `src/farmbench/tools/**`, no handler rewrites an existing order's `fieldId` or `operation`; those fields are only set at creation. `start_work_order` ignores caller-supplied `id` and always generates `WO-<n>` from `state.workOrders.length` (`registry-work-orders.ts:336-337`), so it cannot overwrite a terminal order by id. Probe3 `start_work_order {id:'WO-DONE', operation:'plant', fieldId:'F-001'}` left `ordersAfterRebind` with exactly one order (`WO-DONE`, `operation:'till'`, `status:'complete'`) — no rebind, no overwrite.
- `ALLOWED.complete = []`, `ALLOWED.cancelled = []`, `ALLOWED.failed = []` (`work-orders.ts:340-342`) mean the legal state machine has no outgoing edge from a terminal status. `activate_work_order` on a complete order is cleanly refused (`VALIDATION_ERROR "complete -> reserved"`, probe3).
- Every mutator preserves `fieldId`/`operation` by object spread; none accepts a new field or operation argument.

## What is broken or missing for an AI agent

- **Terminal immutability is structural, not enforced:** `completeWorkOrder` only sets `status`, clears `machineId`/`operatorId`, and returns a new object. It does not freeze the record, and any engine caller that spreads `{...order, fieldId: 'F-002'}` can rebind a completed order. There is no invariant that an order's field/operation is immutable once terminal (the hub checks status membership and identifier uniqueness, not per-order field stability across a transition).
- **`reorder_work_order` does mutate terminal orders.** `registry/scheduler.ts#reorder_work_order:385-420` calls `carry-over.ts#reorderWorkOrder:223-232`, which has no terminal guard (it only validates the priority integer). Probe3 injected a `complete` order and called `reorder_work_order`; result `ok:true`, priority changed **0 → 99**, status still `complete`. Priority is scheduling-relevant metadata, so a "terminal" record remains writable through the public surface.
- **Settlement failure rewrites `complete` → `failed` by direct spread** in `scheduler/index.ts#failCropSettlement:79-98`, bypassing `assertTransition` (see stage 7). This is a second post-terminal status write.
- The persona phrase "done/cancelled" does not match the runtime's `complete/cancelled/failed` (stage 2), which can mislead an agent building a rebinding test.

## Fix

1. Add a terminal guard to `reorder_work_order` (and to `reorderWorkOrder`): return `WORK_ORDER_TERMINAL` / `VALIDATION_ERROR` when `isTerminalStatus(order.status)`.
2. Add an invariant that a terminal order's `fieldId`, `operation`, `acres`, and `effectData` cannot change across ticks (compare against the prior snapshot), or freeze those fields behind a `readonly` builder so an accidental spread cannot rebind them.
3. Route `failCropSettlement` through `failWorkOrder` so post-terminal status changes use the same guarded helper (stage 7).

## Evidence citations

`src/farmbench/engine/scheduler/work-orders.ts#createWorkOrder:345-419`, `#completeWorkOrder:1055-1067`, `#ALLOWED:340-343`; `src/farmbench/tools/registry-work-orders.ts:336-337`; `src/farmbench/tools/registry/scheduler.ts#reorder_work_order:385-420`; `src/farmbench/engine/scheduler/carry-over.ts#reorderWorkOrder:223-232`; `src/farmbench/engine/scheduler/index.ts#failCropSettlement:79-98`; probe3 `rebindViaStart`/`ordersAfterRebind`, `reorderDone`/`priorityAfterReorderDone`, `activateDone`.
