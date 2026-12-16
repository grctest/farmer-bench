# Stage 1 — Orientation

Question: does the agent see queued orders, priorities, coverage `cellM` and per-zone progress before a scheduling pass?

## What works

- **source-verified** `engine/observe-views.ts:2069` derives the coverage note from
  `workOrderCoverageNote(order)`, and `tools/registry/scheduler.ts:1149` returns
  `coverage: workOrderCoverageView(prior)` which includes `zones`, `zoneProgress`, `doneAcres`,
  `doneRuns` and `mapNote`.
- **source-verified** `workOrderCoverageNote` (work-orders.ts:1418-1447) maps the persisted
  `maskDetail` to `{ mapState: full|simplified|unavailable, reason?: run-cap|cell-cap|unsupported-resolution, capValue }`,
  so the agent can tell a cap fallback from a resolution effect.
- **source-verified** `sortWorkOrders` and `selectNextQueuedOrder` read `priority`, `dueDay`,
  `createdTick` and `id` from the order records, which are part of the persisted state.

## Gaps

- Queued-order views do not publish the computed dispatch rank, so the agent cannot see why one queued order will go first without re-implementing `compareWorkOrderUrgency`.

## Fix

- Add `dispatchRank`/`queueWaitTicks` to the queued order view using `queueWaitTicks` and `selectNextQueuedOrder`.
