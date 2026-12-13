# Stage 4 - Legal transitions

Does each documented operation move an order along a permitted edge?

## What works

`ALLOWED` (`src/farmbench/engine/scheduler/work-orders.ts:548-567`) is the transition table:

- `proposed` -> `reserved`, `queued`, `cancelled`
- `reserved` -> `active`, `queued`, `cancelled`
- `queued` -> `reserved`, `active`, `cancelled`
- `active` -> `queued`, `paused_*`, `complete`, `cancelled`, `failed`
- `paused_weather` / `paused_operator` / `paused_zone_blocked` -> `active`, `cancelled`, `failed`
- `complete` / `cancelled` / `failed` -> nothing

Each lifecycle helper consults it through `assertTransition`: `reserveWorkOrder` (`:708-720`), `activateWorkOrder` (`:732-757`), `queueWorkOrder` (`:774-792`), `pauseWorkOrder` (`:799-822`), `cancelWorkOrder` (`:853-862`), `failWorkOrder` (`:865-874`), `completeWorkOrder` (`:1482-1492`). `resumeWorkOrder` (`:825-850`) re-implements the paused -> active edge with its own guard rather than calling `assertTransition`, but the edge it enforces matches the table.

Tool paths exercise the table:
- `start_work_order` / specialized creators mint `proposed` (`createWorkOrder`, `:636`), then `activate_work_order` reserves and activates (`reserveWorkOrder` -> `activateWorkOrder`) or queues under capacity (`queueWorkOrder`, `src/farmbench/tools/registry-work-order-activation.ts:1065`).
- `pause_work_order` -> `paused_operator` (`src/farmbench/tools/registry/scheduler.ts:440-484`), `cancel_work_order` -> `cancelled` (`:486-532`), `resume_work_order` -> `active` (`:1297-1445`).
- The scheduler itself pauses (`paused_weather`, `paused_zone_blocked`), resumes, fails, and completes orders during ticks (`src/farmbench/engine/scheduler/index.ts`).

## What is broken or missing

- Some legal edges are only reachable internally, not from a tool: `paused_* -> failed` and `active -> failed` are performed by scheduler/water-rights failure paths (`src/farmbench/engine/scheduler/index.ts:140-170`, `src/farmbench/engine/water-rights.ts:1640-1665`), and `paused_zone_blocked -> active` is reachable only through `resume_work_order`, not `activate_work_order` (`FB-03-02`).
- `resumeWorkOrder` duplicating the table instead of calling `assertTransition` is a drift risk: if the table changed, resume would not follow it.

## How to fix

- Route `resumeWorkOrder` through `assertTransition(order, 'active')` (it already validates the same edge) so one authority owns every status change.
- Fix `FB-03-02` by treating every `isPaused(order)` status as a resume in `activateOperationWorkOrder`.

## Evidence

- `src/farmbench/engine/scheduler/work-orders.ts:548-567,636,708-874,1482-1492`; `src/farmbench/tools/registry-work-order-activation.ts:1065`; `src/farmbench/tools/registry/scheduler.ts:440-532,1297-1445`; `src/farmbench/engine/scheduler/index.ts:140-170`; `src/farmbench/engine/water-rights.ts:1640-1665`.
- `lat.md/scheduler.md#Work orders`.
- Runtime: not re-probed.
