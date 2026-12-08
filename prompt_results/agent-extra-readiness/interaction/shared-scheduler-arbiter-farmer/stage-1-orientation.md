# Stage 1: Orientation

Do observation tools surface queued work orders, their priorities and their
originating enterprises before dispatch?

**Verdict: Functional.**

| Field | Evidence |
| --- | --- |
| Tool/schema | `get_observation`, `get_work_orders`/work-order views, `get_action_capacity` |
| Registration/availability | Always registered |
| Handler | `buildObservation` (`engine/observe.ts`) and `observe-views.ts` |
| Engine mutation | None (read-only) |
| Scheduler/Night caller | Not applicable |
| Persisted state/invariants | Reads `state.workOrders` |
| Observation/alert | Work-order view publishes `priority` (`observe-views.ts:3198`) and `enterpriseId` when present (`:3214-3216`); queued-order notices include priority and due day (`:3296`) |
| Ledger/NAV | None |
| Source symbol | `src/farmbench/engine/observe-views.ts#workOrderView` |
| Evidence class | source-verified |

## What works

- Priority, status, due day, field and (when set) enterprise id are visible
  before dispatch.
- `get_action_capacity` reports the same capacity the scheduler uses.

## What is broken or missing

- `enterpriseId` is stamped on every new order by `createWorkOrder`
  (`work-orders.ts:608`) and defaults to `fieldId`, so the view shows a field
  id rather than a real enterprise identity (see stage 3, F02-2).

## Fix

See F02-2: stamp a real enterprise id at order creation.
