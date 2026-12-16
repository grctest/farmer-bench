# Stage 1 — Orientation

Question: does the agent see each order's current status and available operations before acting?

## What works

- **source-verified** `src/farmbench/engine/observe-views.ts:4807` filters `state.workOrders`
  through `TERMINAL_WORK_ORDER_STATUSES` for the active order view, and
  `:4730` publishes `qualifiedOperations: WORK_ORDER_OPERATIONS.filter(...)`, so the agent sees
  the operation vocabulary and its own qualified subset.
- **source-verified** `src/farmbench/tools/registry/scheduler.ts` exposes list/status/verify
  actions over orders, returning the order record (status, machine/operator bindings,
  coverage) after each mutation.
- **source-verified** `observe.ts#buildObservation` includes the work-order-derived deadline and
  diagnostics slices (e.g. `unfinishedWorkOrderIds` via `phase-advance.ts#workOrderDiagnostics`).

## Gaps

- The available *transitions* per status are not published; the agent only learns the legal
  next states from `ALLOWED` by trying (or from source).

## Fix

- Publish `legalNextStatuses: ALLOWED[order.status]` on each order view by exporting a
  `legalTransitionsFor(status)` helper from `engine/scheduler/work-orders.ts`.
