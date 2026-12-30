# 1. Orientation

**Question:** does the agent see each order's current status and available operations before acting?

## What the docs promise

- `lat.md/scheduler.md#Work orders` — "A work order tracks operation, field or zone, progress, status, and resume conditions", with `WorkOrderState` (`src/farmbench/engine/scheduler/work-orders.ts#WorkOrderState`).
- `lat.md/tool-domains.md#Work-order tools` — work-order tools create, activate, pause, resume, cancel and terminate.
- `lat.md/tool-catalog.md` — `get_observation`, `get_validity_status`, `get_fields`, `get_inventory`, `get_work_orders` and `get_notices` are the always-available read surface.

## What the code does

- `buildObservation` (`src/farmbench/engine/observe.ts`) exposes `workOrders: WorkOrderObservation[]` (`observe.ts:4865`) and delta changes (`observe.ts:4936`). `WorkOrderObservation` (`observe.ts:2858`) picks `id, operation, fieldId, status, progressPct, pausedReason, priority, dueDay, machineId, operatorId, acres, domain, enterpriseId, pausedDay, pausedYearIndex, resumeConditions, stale, dueYearIndex, createdTick, startedTick, committedZones` plus derived fairness/gate fields.
- `observe-views.ts:7331-7332` filters `state.workOrders` by `!TERMINAL_WORK_ORDER_STATUSES.has(order.status)` before projecting them, so completed/cancelled/failed orders are intentionally hidden from the main observation.
- Alerts for work orders (`observe-views.ts:7472-7545`) exist only for `proposed`, `queued` and the three `paused_*` statuses, naming the enabling tool (`activate_work_order`, `get_action_capacity`, `resume_work_order`, `get_zone_status`, `repair_machine`, `delegate_work_order`). `active` and terminal orders get no alert.
- `get_work_orders` (`src/farmbench/tools/registry/observe.ts:507`) returns the raw `state.workOrders` array (optional `cursor`/`limit` paging), so terminal orders remain reachable by an explicit read.
- `get_action_capacity` and `get_work_order_resume` (`src/farmbench/tools/registry/scheduler.ts:194, 1181`) give capacity and resume-visibility views.

## Runtime evidence (`probes/probe-lifecycle.seed1.ts`, `probe-settlement.seed1.ts`)

- After `start_work_order` the observation exposed the order with `status: "proposed"`, `operation: "till"`, `progressPct: 0`, `pausedReason: null` and `machineId/operatorId: null`.
- `exposesStatus: true`, `exposesOperation: true`, `exposesAvailableOperations: false` — there is no `availableOperations` / `availableTransitions` field.
- The alert for the proposed order listed `enablingTool: "activate_work_order"`.
- After completion, `terminalVisibleInObservation: false` while `get_work_orders` still returned the `complete` order (`stateWorkOrderCount: 1`).

## Verdict

**Partial.** The agent can always see an order's current status and operation, and for the common non-active cases sees a suggested enabling tool. It cannot see the legal next transitions for an arbitrary status, and a completed order silently disappears from the primary observation.

## Fixes

- Add a derived `allowedTransitions` field to `WorkOrderObservation` from the single `ALLOWED` table (`work-orders.ts:578`) so the agent never has to infer legal edges from tool descriptions.
- Either keep a bounded `recentlyCompleted` slice in the observation or document the filter; a completing agent currently has to call `get_work_orders` to confirm its own settlement.

