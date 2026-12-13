# Stage 1 - Orientation

Does the agent see each order's current status and available operations before acting?

## What works

- `get_work_orders` returns the raw work-order records (paged by `cursor`/`limit`), so `status`, `operation`, `progressPct`, bindings and due dates are all visible, including terminal history (`src/farmbench/tools/registry/observe.ts:444-470`).
- The observation's `workOrders` slice carries status, operation, progress, paused reason/day/year, priority, resume conditions, machine/operator, acres, domain, enterprise, optional zone truth, and engine-derived gate truth (`operatorQualified`, `operatorFatigue`, `daylightLegal`, automation load/backup, machine service due) - see `WorkOrderObservation` (`src/farmbench/engine/observe.ts:1651-1680`), `workOrderGateView` (`src/farmbench/engine/observe-views.ts:1635-1685`) and the slice builder (`:4183-4205`).
- Paused and overdue orders also surface through the carryover view with `overdueDays`, `overdueBumps`, `windowOpen` and `machineHoldRemainingDays` (`src/farmbench/engine/observe.ts:3130-3165`), plus the Night resume plan (`get_night_resume_plan`, `src/farmbench/tools/registry/scheduler.ts:1463-1510`).
- Work-order tools publish descriptions of what each does (`start_work_order`, `activate_work_order`, `pause_work_order`, `cancel_work_order`, `reorder_work_order`, `resume_work_order` in `src/farmbench/tools/registry/scheduler.ts:340-590,1297-1445`).

## What is broken or missing

- **`FB-03-05` (Low): the legal next steps are not published anywhere an agent can read.** `ALLOWED` is a private table (`src/farmbench/engine/scheduler/work-orders.ts:548-567`), there is no exported helper that lists allowed transitions, and neither `get_work_orders` nor the observation includes a per-order "available operations" list or an enabling tool for the next legal move. The agent must know the lifecycle by trial and error (and a wrong guess costs a round via a domain rejection).
- The observation's `workOrders` slice deliberately drops terminal orders (`src/farmbench/engine/observe-views.ts:4183`, `TERMINAL_WORK_ORDER_STATUSES` at `:36`), so terminal state is only visible through `get_work_orders`. That is acceptable for a working view but means "is this order done?" is not in the compact observation.

## How to fix

- Export the transition table and add `nextOperations: readonly WorkOrderOperation[]` (or `allowedTransitions`) plus an `enablingTool` per order to `WorkOrderObservation`; derive it from `ALLOWED` so the documentation and the runtime cannot drift.
- Optionally keep a one-line terminal summary in the observation (`completedThisYear`, `cancelledThisYear`) instead of dropping terminal orders entirely.

## Evidence

- `src/farmbench/tools/registry/observe.ts:444-470`; `src/farmbench/engine/observe.ts:1651-1680,3130-3165`; `src/farmbench/engine/observe-views.ts:36,1635-1685,4183-4205`; `src/farmbench/engine/scheduler/work-orders.ts:548-567`.
- `lat.md/scheduler.md#Work orders`.
- Runtime: not re-probed.
