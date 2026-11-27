# Stage 1 — Orientation

## Question

Does the agent see each order's current status and available operations before acting?

## Intended contract (docs)

`lat.md/scheduler.md#Work orders` (lines 9–11) says a work order tracks operation, field, progress, status, and resume conditions, and names `createWorkOrder`, `advanceWorkOrder`, and `completeWorkOrder` as its life cycle. `lat.md/tools.md#Observations` (lines 21–25) states that `buildObservation` projects work orders, filters terminal orders, and surfaces proposed orders as `work_order` alerts naming `activate_work_order`. `lat.md/tool-catalog.md#Field and animals` names `schedulerToolEntries` as the order-management group.

## What works

- All ten lifecycle tools are registered and morning-available in the `--seed 1` probe: `get_observation`, `get_work_orders`, `start_work_order`, `activate_work_order`, `pause_work_order`, `resume_work_order`, `cancel_work_order`, `reorder_work_order`, `verify_field`, `end_phase`.
- `buildObservation` carries `workOrders`, `workOrderCount`, and `workOrderIds` (probe1 `obsKeys`). After creating a till order, the observation entry exposes 13 fields including `status`, `operation`, `fieldId`, `progressPct`, `pausedReason`, `machineId`, `operatorId` (probe2 `observationWorkOrders`).
- A proposed order produces an actionable alert: `"till order WO-001 is proposed, not scheduled — call activate_work_order with machine_id and operator to run it"` with `enablingTool: "activate_work_order"` (inline orientation probe).
- `get_work_orders` is reachable and returns the full order records, including terminal ones (`ok:true` in probe1/probe4).

## What is broken or missing for an AI agent

- **No legal-transition vocabulary in the view.** The observation work-order entry (13 keys) has no `allowedOperations` / `nextStatuses` field. `get_work_orders` returns the full record but no transition metadata. The authoritative edge set is the private `ALLOWED` map in `work-orders.ts:324-343`, so an agent cannot learn which actions are legal without triggering them — and illegal attempts are harness faults (see stage 5).
- **Terminal orders vanish from observation.** `buildObservation` filters `TERMINAL_WORK_ORDER_STATUSES` (`observe.ts:1584`); in the full-year probe the final observation reported `workOrderCount:0`, `workOrders:[]` even though a cancelled order still existed in state. The agent must call `get_work_orders` separately to see terminal history.
- **The proposed-order alert names only one of two legal actions.** From `proposed`, `ALLOWED.proposed = ['reserved','queued','cancelled']`, so `cancel_work_order` is also legal, but the alert advertises only `activate_work_order`.

## Fix

1. Export `allowedTransitions(order)` / `availableOperations(order)` from `work-orders.ts` (derived from `ALLOWED`) and include them in each `get_work_orders` row and each `buildObservation` work-order entry.
2. Add a read-only `get_work_order_transitions` tool in `schedulerToolEntries` that returns the legal successor statuses and the tool that realizes each edge.
3. Include terminal orders in a bounded `workOrderHistory` view (status + reason + day) so a 365-day run leaves an observable trail without a separate tool call.

## Evidence citations

`src/farmbench/engine/scheduler/work-orders.ts#ALLOWED:324-343`; `src/farmbench/engine/observe.ts#buildObservation:1584`; `src/farmbench/tools/registry/scheduler.ts#schedulerToolEntries`; probe1 fields `exposure`, `obsKeys`, `obsWorkOrderSampleKeys`; probe2 `observationWorkOrders`; probe4 `finalObservation`; inline orientation probe alert/`opportunityTools`.
