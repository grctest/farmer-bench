# Stage 1 — Orientation

The agent should see queued work orders, priorities and originating enterprise before dispatch.

## Intent (docs)

`lat.md/scheduler.md#Scheduling loop` says dispatch order comes from deterministic `sortWorkOrders` priority; `lat.md/state-model.md#Active domains` defines the multi-enterprise context.

## Source-verified

- `src/farmbench/engine/observe.ts#WorkOrderObservation:1170-1190` includes `priority`, `dueDay`, `enterpriseId`, `domain`, `status`, `machineId`, `operatorId`, `pausedReason`, `stale`, `resumeConditions`, and `buildObservation` publishes `workOrders` (`:2327`, `:2655`) plus counts `queuedWorkOrders`/`pausedWorkOrders` (`:244-249`). A provider can therefore see both priority and enterprise identity before submitting more work.
- `lat.md/runner-scripts.md#Whole-farm planning and budgeting` describes a plan that feeds many enterprises into one queue; no separate hidden queue exists in source — all work orders live in `state.workOrders` and the scheduler reads that array directly (`scheduler/index.ts:636-645`, `:1059-1061`).

## Verdict

**Works.** Orientation exposes exactly the fields needed to reason about arbitration.
