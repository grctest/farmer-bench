# Stage 1 — Orientation

**Question:** do observation tools surface queued work orders, their priorities
and their originating enterprises *before* dispatch?

## Live surface

| Tool / symbol | Source | What an agent sees |
|---|---|---|
| `get_observation` | `src/farmbench/tools/registry/observe.ts#observeToolEntries` (invoke at 320–359) → `src/farmbench/engine/observe.ts#buildObservation` | Full agent view, rebuilt each round |
| `WorkOrderObservation` | `src/farmbench/engine/observe.ts:1949–1972` | `id`, `operation`, `fieldId`, `status`, `progressPct`, `pausedReason`, **`priority`**, `dueDay`, `machineId`, `operatorId`, `acres`, `domain`, **`enterpriseId`**, `createdTick`, `startedTick`, `resumeConditions`, `stale`, `dueYearIndex`, `pausedDay/YearIndex`, `committedZones` |
| queued fairness read | `src/farmbench/engine/observe.ts:1978–1982`, projected at `src/farmbench/engine/observe-views.ts:4834–4842` | `fairness: { waitTicks, starvationWaitTicks, longestWaiting }` for `status==='queued'` only |
| `get_work_orders` | `src/farmbench/tools/registry/observe.ts:450–469` | Raw paged `state.workOrders` (cursor/limit ≤ 200), i.e. every persisted field including `priority`, `enterpriseId`, `createdTick`, `overdueBumps` |

`observe-views.ts#buildDetailedObservation` computes `longestWaiting` once via
`src/farmbench/engine/scheduler/work-orders.ts#longestWaitingQueued`
(`observe-views.ts:4819`) and stamps `longestWaiting` per queued order using the
same `queueWaitTicks` the live selector uses (`work-orders.ts:1691–1699`). So
the agent sees the *same* age signal the scheduler arbitrates on.

## What works

- Priority and enterprise identity are both in the observation before dispatch
  (`observe.ts:1957,1963`; `observe-views.ts:4830,4858–4860`).
- The `fairness` block discloses the starvation threshold and whether this
  order is currently longest-waiting — an agent can deliberately watch a
  low-priority enterprise cross the threshold.
- `lat.md/web-client.md#Work orders desk` documents "status groups, priority
  queue with fairness notes" (`web-client.md:1232`), so the UI and the agent
  view agree.
- `get_work_orders` gives an unfiltered escape hatch for full queue truth.

## What is broken / missing for an AI agent

1. **`enterpriseId` cannot be set through any public work-order tool.**
   `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder`
   builds the order at lines 1262–1286 and never passes `enterpriseId` or
   `priority`; `src/farmbench/engine/scheduler/work-orders.ts#createWorkOrder`
   therefore defaults `enterpriseId: input.enterpriseId ?? input.fieldId`
   (line 623). A grep over `src/farmbench/tools` finds `enterpriseId` only in
   `input-schema-fallbacks.ts` (alias/closed-key list) and
   `registry/diversification.ts#retire_enterprise` — no order-creation tool
   accepts it. Live chain:
   `field-work tool → createOperationWorkOrder → createWorkOrder → sortWorkOrders (work-orders.ts:1578)`.
   The comparator's "enterprise" is thus the **field id** for every
   agent-created order; two enterprises sharing a field cannot be arbitrated
   as distinct queues. See finding F1.
2. `fairness` is absent on non-queued orders; an agent cannot see how long an
   *active* low-priority order has been waiting before it was preempted.

## Fix

- Thread `enterpriseId` / `enterprise_id` through the work-order tool schemas
  and `createOperationWorkOrder` into `CreateWorkOrderInput`, validate non-empty
  (`createWorkOrder` already rejects empty at lines 605–607), and echo it in
  tool result data. If field-scoping is intentional, state in
  `lat.md/scheduler.md#Work orders` that "enterprise" in queue arbitration
  means `fieldId` unless an engine caller supplies `enterpriseId`.
- Add a compact `perEnterprise` queue summary (counts, max `waitTicks`) to
  `buildObservation` so the agent can see starvation across enterprises in one
  read.
