# Stage 1 — Orientation

## Question

Do observation tools surface queued work orders, their priorities, and their originating enterprises before dispatch?

## Intended contract (docs)

`lat.md/tools.md#Observations` states `buildObservation` projects "work orders" into one `Observation`; `lat.md/scheduler.md#Work orders` says a work order tracks operation, field, progress, status, and resume conditions. `lat.md/state-model.md#Active domains` says optional enterprises activate from state presence. The persona must be able to see which enterprise an order came from and its priority before deciding what to queue or re-prioritize.

## What works

- The `WorkOrderObservation` shape carries `priority`, `dueDay`, `domain`, and `enterpriseId`. `src/farmbench/engine/observe.ts#buildObservation:858-880` maps every non-terminal order and includes `priority: order.priority` (line 868) and `enterpriseId` (874-876).
- `get_observation` is registered and callable in all phases (`probe-live.ts`: `registry.get_observation = true`).
- For a created order, the observation row returned by the probe was complete: `{id:"WO-001", operation:"till", fieldId:"F-001", status:"active", priority:7, enterpriseId:"F-001", machineId:"utility_tractor_75", operatorId:"W-owner"}`.
- `get_action_capacity` is live and reports queue depth (`src/farmbench/tools/registry/scheduler.ts#get_action_capacity:149-238`, data lines 225-229), so an agent can see `queued`, `active`, `pausedWeather`, and bound-machine counts.

## What is broken or missing for an AI agent

- **Enterprise identity is not agent-settable.** The probe created `start_work_order` with `enterpriseId:"AGENT_ENT_Z"` and observed the stored order with `enterpriseId:"F-001"` (the field id). `createWorkOrder` defaults `enterpriseId` to `input.fieldId` (`src/farmbench/engine/scheduler/work-orders.ts#createWorkOrder:384,403`), and `createOperationWorkOrder` (`src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder:336-351`) never forwards `enterpriseId` from tool args. So "originating enterprise" is really "originating field" — an agent cannot tag two orders on one field with two enterprise identities, and cannot group several fields under one enterprise identity.
- **The fallback schema advertises fields the handler ignores.** `src/farmbench/tools/input-schema-fallbacks.ts:120` lists `enterpriseId` and `:350` lists `dueDay` in `ALL_TOOL_ARG_KEYS`, so a native caller can legitimately send them; `probe-live.ts` shows `dueDay:80` stored as `null`. This is a silent-accept-no-effect seam.
- **Queued/proposed alert text omits enterprise.** `buildObservation:902-919` formats a queued alert as `... queued (priority ${order.priority}, due ${order.dueDay}) ...` (lines 913-914) with no enterprise name, so an agent reading only alerts cannot tell which enterprise is waiting. The structured `workOrders` array does carry it.
- `probe-live.ts` `queuedPriorityAlertSample` was empty at the opening tick because the one created order was immediately activated; this is a coverage limit of the probe, not a missing alert path.

## Fix

1. Forward `enterpriseId`, `priority`, and `dueDay` from tool args into `createWorkOrder` in `createOperationWorkOrder`/`createFertilizerWorkOrder` and the per-operation creators; validate non-empty enterprise ids as `createWorkOrder` already does (work-orders.ts:366-368).
2. Include `enterpriseId` in the queued/proposed alert string at `observe.ts:906-914` so alert-only readers can arbitrate.
3. Remove `enterpriseId`/`dueDay` from `ALL_TOOL_ARG_KEYS` until a handler consumes them, or add per-tool schema entries so the advertised surface matches behavior.

## Evidence citations

`src/farmbench/engine/observe.ts#buildObservation:858-880,893-919`; `src/farmbench/engine/scheduler/work-orders.ts#createWorkOrder:366-368,384,403`; `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder:336-351`; `src/farmbench/tools/input-schema-fallbacks.ts:120,350`; `src/farmbench/tools/registry/scheduler.ts#get_action_capacity:149-238`; probe `probe-live.ts` fields `orientation.*` and `liveSetup.activation`.
