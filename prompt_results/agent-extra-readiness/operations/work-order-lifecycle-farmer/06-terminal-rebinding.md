# 6. Terminal rebinding

**Question:** can a done/cancelled order be rebound to a new field or operation?

## What the docs promise

`lat.md/scheduler.md#Work orders` describes `WorkOrderState` as keyed by field/zone/operation for its whole life. `ALLOWED` gives terminal statuses an empty outgoing list (`work-orders.ts:593-595`), i.e. a terminal order has no legal successor. `lat.md/invariants.md` says work-order shape is validated on every tick and persisted read.

## What the code does

- There is **no tool or engine helper that rewrites `fieldId`, `operation`, `zones`, or `acres` of an existing order**. Creation is `createWorkOrder` (`work-orders.ts:601`); all subsequent writes are status/progress/binding/priority mutations.
- Rebinding to a new machine/operator is only possible through `activate_work_order` → `reserveWorkOrder` (`work-orders.ts:739`) → `assertTransition` (`work-orders.ts:1861`). `ALLOWED['complete' | 'cancelled' | 'failed']` is `[]`, so the guard throws `FarmBenchError('LIMIT_REACHED')`.
- Other terminal-touching tools: `resume_work_order` (`VALIDATION_ERROR`, not paused), `pause_work_order` / `cancel_work_order` (`LIMIT_REACHED`), `delegate_work_order` (`WORK_ORDER_NOT_QUEUED`, `delegation.ts:864`), `verify_field` (creates a **new** order; does not reuse the terminal one), `reorder_work_order` (priority only), `set_resume_conditions` (resume gates only).
- `assertWorkOrders` (`state/invariants.ts:1012`) requires every order's `fieldId` to exist and any bound machine/operator to exist, so a forged rebinding would fail the invariant gate rather than silently persist.

## Runtime evidence (`probes/probe-lifecycle.seed1.ts`)

On the `complete` order (and separately on a `cancelled` order):

| Attempt | Result | Order after |
|---|---|---|
| `activate_work_order` with same machine | `MACHINE_OUT_OF_SERVICE` (domain, state unchanged) | `complete`, `machineId: null`, `operatorId: null` |
| `activate_work_order` with other machine | `IMPLEMENT_INCOMPATIBLE` / `MACHINE_OUT_OF_SERVICE` | unchanged |
| `resume_work_order` | `VALIDATION_ERROR` | unchanged |
| `pause_work_order` | `LIMIT_REACHED` | unchanged |
| `cancel_work_order` | `LIMIT_REACHED` | unchanged |
| `activate_work_order` on `cancelled` | `MACHINE_OUT_OF_SERVICE` (domain) | `cancelled` |
| `cancel_work_order` again on `cancelled` | `LIMIT_REACHED` | `cancelled` |
| `reorder_work_order` (priority 9) | `OK` — **mutates terminal** | `complete`, priority 9 |
| `set_resume_conditions` (`min_soil_temp: 12`) | `OK` — **mutates terminal** | `complete`, resumeConditions set |

`terminalStateAfterAttempts`: `status: "complete"`, `progressPct: 100`, `machineId: null`, `operatorId: null` — no rebinding occurred.

## Verdict

**No rebinding is possible.** A terminal order cannot be moved back to an active/reserved/queued state, cannot bind a new machine/operator, and no tool can change its field or operation. Two advisory fields (`priority`, `resumeConditions`) remain writable on terminal orders (F-04), and a terminal-status refusal can be masked by earlier machine gates (F-09), but the core immutability guarantee holds.

## Fixes

- Reject `reorder_work_order` and `set_resume_conditions` on terminal statuses (F-04).
- Move the terminal guard to the top of `activateOperationWorkOrder` (F-09).

