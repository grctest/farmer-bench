# 01 — Orientation

## Scope

Do observation tools surface queued work orders, their priorities and their originating enterprises before dispatch?

## Contract

`lat.md/scheduler.md#Scheduling loop` says dispatch order comes from deterministic `sortWorkOrders` priority; `lat.md/state-model.md#Active domains` describes enterprises that activate from state presence. `lat.md/tools.md` documents that `buildObservation` projects work orders and that proposed orders surface as alerts naming `activate_work_order`.

## Source trace

- `src/farmbench/engine/observe.ts#buildObservation` (line 5509) returns an `Observation` whose `workOrders` field is `readonly WorkOrderObservation[]` (observe.ts:4865).
- `WorkOrderObservation` (observe.ts:2858) includes `id, operation, fieldId, status, progressPct, pausedReason, priority, dueDay, machineId, operatorId, acres, domain, enterpriseId, pausedDay, pausedYearIndex, resumeConditions, stale, dueYearIndex, createdTick, startedTick, committedZones`.
- `src/farmbench/engine/observe-views.ts:7383` adds a `fairness` block only when `order.status === 'queued'`: `waitTicks` (via `queueWaitTicks`), `waitDays`, `starvationWaitTicks` (=`STARVATION_WAIT_TICKS` = 40), `longestWaiting` (via `longestWaitingQueued`).
- Live caller chain: `get_observation` tool (`src/farmbench/tools/registry/observe.ts:350`) → `buildObservation`; also `src/farmbench/runner/delegation.ts:123`.
- `get_action_capacity` (`src/farmbench/tools/registry/scheduler.ts:194`) additionally reports `workOrders`, `queued`, `pausedWeather`, `active` and per-paused-order `predictedClearTick`.

## Evidence (`probe-verified`, seed 1)

After `start_work_order` twice on `F-001` and activating the first:

```
obs: [{"id":"WO-001","status":"active","priority":0,"enterpriseId":"F-001","domain":"crop"},
      {"id":"WO-002","status":"proposed","priority":0,"enterpriseId":"F-001","domain":"crop"}]
```

For a queued order, `buildObservation` at tick 45 returned:

```json
{"id":"WO-Q","status":"queued","priority":4,"enterpriseId":"H-001","domain":"crop",
 "fairness":{"waitTicks":45,"waitDays":11,"starvationWaitTicks":40,"longestWaiting":true}}
```

## What works

- Priority, status, domain, enterprise id and queue fairness are visible `before dispatch` through `get_observation` and `get_action_capacity`.
- Queue age is exposed relative to the same threshold the selector uses (`STARVATION_WAIT_TICKS`), so an agent can see when an order should reach the fairness escape.

## What is broken or missing

- **Enterprise identity is really a field identity for crop orders.** `createWorkOrder` sets `enterpriseId: input.enterpriseId ?? input.fieldId` (`src/farmbench/engine/scheduler/work-orders.ts:639`), and the public `start_work_order` schema does not accept `enterpriseId`, `domain` or `priority` (`src/farmbench/tools/input-schema-fallbacks.json`; `schemaWithExtraArgs('start_work_order', ...)` in `src/farmbench/tools/registry/scheduler.ts:347`). The only live producer that stamps a real enterprise id is `src/farmbench/engine/herd-work.ts:342` (`enterpriseId: herd.id`, `domain: 'livestock'`). So a crop order shows `enterpriseId: "F-001"` — the field, not the enterprise.
- The observation block does not explain that `reorder_work_order` is the tool that sets priority; the agent has to discover it from the tool list.
- No per-enterprise queue summary (counts, max wait) exists in the observation; the readout is per order only.

## Fix

- Accept `enterpriseId` / `domain` / `priority` on `start_work_order` and forward them through `createOperationWorkOrder` (`src/farmbench/tools/registry-work-orders.ts:1311`) into `createWorkOrder`, or default crop orders to a stable enterprise key (`'crop'`) instead of `fieldId`.
- Optionally add an `enterpriseQueue` summary to the observation (`queued`, `active`, `maxWaitTicks` per enterprise).

Evidence class: `source-verified` + `probe-verified (seed 1)`.
