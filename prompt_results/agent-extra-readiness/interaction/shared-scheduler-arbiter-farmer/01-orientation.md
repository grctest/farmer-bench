# Stage 1 — Orientation

Do observation tools surface queued work orders, priorities and originating enterprises before dispatch?

## Intent (docs)

`lat.md/scheduler.md#Scheduling loop`: deterministic priority dispatch and preemption; `lat.md/state-model.md#Active domains`: multi-enterprise context.

## Source-verified

- `src/farmbench/engine/observe.ts#WorkOrderObservation` publishes `enterpriseId` as optional (`:1184`); `buildObservation` includes `workOrders` (`:2529`). **[source-verified]**
- `src/farmbench/engine/scheduler/work-orders.ts:333-360` stores `enterpriseId?`, `priority`, `machineId`, `status` on each `WorkOrderState`; the creation path at `:517` stamps `enterpriseId: input.enterpriseId ?? input.fieldId`. **[source-verified]**

## Verdict

**Partial.** Orders, priorities and enterprise identity are visible, but an order without an explicit `enterpriseId` is silently keyed by its field, so the agent's enterprise-level view and the scheduler's fairness unit can diverge (F3).
