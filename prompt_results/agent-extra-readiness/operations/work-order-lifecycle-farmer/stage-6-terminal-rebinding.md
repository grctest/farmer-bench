# Stage 6 - Terminal rebinding

Can a done/cancelled order be rebound to a new field or operation?

## What works

- **Field/operation rebinding: no path found.** Every tool that mutates an existing order either refuses terminal orders or only touches non-identity fields:
  - `activate_work_order` -> terminal order reaches `assertTransition` and is refused (`src/farmbench/tools/registry-work-order-activation.ts:1076-1093`; `work-orders.ts:564-566`).
  - `resume_work_order` -> tool returns `VALIDATION_ERROR` unless `isPaused` (`src/farmbench/tools/registry/scheduler.ts:1315-1327`).
  - `pause_work_order` / `cancel_work_order` -> `assertTransition` refuses terminal (`work-orders.ts:548-567,799-822,853-862`).
  - `delegate_work_order` -> only queued/proposed orders are delegated (`src/farmbench/tools/registry/delegation.ts:276-340`; refusal `WORK_ORDER_NOT_QUEUED`).
  - `reorder_work_order` -> changes priority only (`carry-over.ts:496-505`), never `fieldId`/`operation`.
  - Zone tools operate on newly created or live orders (`src/farmbench/tools/registry-work-order-zones.ts:269-330,470-505`); `commitZone` is idempotent and locked to completed zones (`lat.md/scheduler.md#Coverage and zones`).
- Binding release is centralized for the helper paths: `withReleasedBindings` clears machine/operator on `complete`, `cancel`, `fail` (`work-orders.ts:759-771`), and `queueWorkOrder` releases on downgrade (`:774-792`).

## What is broken or missing

- **`FB-03-04` (Low): terminal orders are not immutable under `reorder_work_order`.** `reorderWorkOrder` has no terminal guard (`src/farmbench/engine/scheduler/carry-over.ts:496-505`) and the tool applies it to any found order then records priority telemetry (`src/farmbench/tools/registry/scheduler.ts:534-590`). A completed/cancelled/failed order can have its priority changed (and a resume-telemetry record minted) after it is terminal. It is not a field/operation rebind, but it contradicts "terminal orders cannot be rebound" in the broad sense.
- **`FB-03-01` (Medium) also concerns terminal immutability**: `requeueBlockedWorkOrder` rewrites an order's status to `queued` directly (stage 7), and the winterise path mints a terminal order outside the lifecycle authority.
- Terminal orders retain `machineId`/`operatorId` only if a bypass path wrote them; the invariant gate does not check the terminal-release rule (stage 2).

## How to fix

- `FB-03-04`: refuse terminal orders in the `reorder_work_order` tool (or in `reorderWorkOrder`) with a domain code such as `WORK_ORDER_TERMINAL`, or explicitly document priority as mutable.
- Enforce the terminal-release invariant in `assertWorkOrders`.

## Evidence

- `src/farmbench/engine/scheduler/work-orders.ts:548-567,759-792,799-862`; `src/farmbench/engine/scheduler/carry-over.ts:496-505`; `src/farmbench/tools/registry/scheduler.ts:534-590,1315-1327`; `src/farmbench/tools/registry-work-order-activation.ts:1076-1093`; `src/farmbench/tools/registry/delegation.ts:276-340`; `src/farmbench/tools/registry-work-order-zones.ts:269-330,470-505`.
- `lat.md/scheduler.md#Work orders`.
- Runtime: not re-probed.
