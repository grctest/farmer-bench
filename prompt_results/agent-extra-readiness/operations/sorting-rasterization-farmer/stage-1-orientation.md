# Stage 1 - Orientation

Does the agent see queued orders, priorities, coverage `cellM` and per-zone progress before a scheduling pass?

## What works

- `get_work_orders` returns the raw order records (`src/farmbench/tools/registry/observe.ts:444-470`), which include `priority`, `status`, `progressPct`, `zoneProgress`, and `coverage` (`cellM`, `doneRuns`, `doneAcres`, optional `polygon`, `dirtyChunks`) - see `WorkOrderState` (`src/farmbench/engine/scheduler/work-orders.ts` type imports; `Coverage` fields at `:405`).
- The compact observation's `workOrders` slice carries priority, status, progress, paused state, bindings, zone progress, doneAcres and gate truth (`WorkOrderObservation`, `src/farmbench/engine/observe.ts:1651-1680`; slice `src/farmbench/engine/observe-views.ts:4183-4205`), but deliberately omits `coverage.doneRuns`/`cellM`.
- Dispatch order is inspectable: the queue is the sorted order (`sortWorkOrders`) and paused orders expose `overdueBumps`, `windowOpen`, `machineHoldRemainingDays` (`src/farmbench/engine/observe.ts:3130-3165`).
- `get_action_capacity` reports slots/queue depth (`src/farmbench/tools/registry/scheduler.ts:193-230+`), and `get_night_resume_plan` publishes the resume plan.

## What is broken or missing

- **`FB-05-03` (Low): the mask mode is not durably visible.** The observation never shows `coverage.cellM` or `doneRuns`, and the fallback note is a transient notice (stage 5-6). An agent must fetch raw orders and infer from run shapes whether the mask is cell-based or permille bands.
- Per-zone progress is visible only for live orders in the observation; terminal orders are dropped (`src/farmbench/engine/observe-views.ts:4183`).

## How to fix

- Add `coverage: {cellM, doneAcres, runCount, maskMode}` from `workOrderCoverageView` (`src/farmbench/engine/scheduler/work-orders.ts:1386-1403`) to `WorkOrderObservation`, so the mask mode and cap state are readable without raw rows.
- Expose the last `WORK_ORDER_MASK_FALLBACK` reason per order.

## Evidence

- `src/farmbench/tools/registry/observe.ts:444-470`; `src/farmbench/engine/observe.ts:1651-1680,3130-3165`; `src/farmbench/engine/observe-views.ts:4183-4205`; `src/farmbench/engine/scheduler/work-orders.ts:1386-1403`; `src/farmbench/tools/registry/scheduler.ts:193-230`.
- `lat.md/scheduler.md#Coverage and zones`.
- Runtime: not re-probed (no probe script run).
