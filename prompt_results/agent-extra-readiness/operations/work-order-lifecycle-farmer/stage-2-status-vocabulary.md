# Stage 2 - Status vocabulary

Is `WORK_ORDER_STATUSES` the complete set the runtime actually uses?

## What works

- `WORK_ORDER_STATUSES` (`src/farmbench/engine/scheduler/work-orders.ts:124-135`) is ten statuses: `proposed`, `reserved`, `queued`, `active`, `paused_weather`, `paused_operator`, `paused_zone_blocked`, `complete`, `cancelled`, `failed`, with `WorkOrderStatus` derived from it (`:138`). `WorkOrderState.status` is typed with it, so TypeScript rejects any other literal in typed code.
- The state invariant gate checks membership on every validated state: `if (!WORK_ORDER_STATUSES.includes(order.status)) throw` (`src/farmbench/engine/state/invariants.ts:836-842`), so a persisted or handler-written status outside the set is rejected at the Night close/snapshot boundary.
- Status groups are derived from the same set, not re-listed: `RESOURCE_HOLDING_STATUSES` (`work-orders.ts:1724-1734`), `TERMINAL_ORDER_STATUSES` (`:1558-1562`), `isPaused` helpers, observation `TERMINAL_WORK_ORDER_STATUSES` (`observe-views.ts:36`), phase-advance's terminal set (`runner/phase-advance.ts:32-36`), and `TERMINAL_WORK_ORDER_STATUS`.

## What is broken or missing

- The vocabulary is complete, but membership is not the only thing the runtime assumes: the invariant gate does **not** check that a terminal order has released its machine/operator bindings, nor that non-terminal statuses agree with progress. Only `active`/`reserved` are required to bind (`invariants.ts:853-860`). Direct status writes (stage 7) can therefore produce a terminal order that still holds an id, and the gate would not notice (slot readers ignore terminal statuses via `RESOURCE_HOLDING`, so the practical impact is an audit-trail inconsistency, not a lost slot).
- `WORK_ORDER_STATUSES` is also duplicated as string literals in some places (`'complete' as const` writes, `['complete','cancelled','failed']` filters in `registry/infrastructure.ts:1053` and `registry-work-orders.ts`), which is how the bypasses in stage 7 stay type-legal while skipping the transition authority.

## How to fix

- Add an invariant: terminal status implies `machineId === null && operatorId === null` (and `lastMachineId` retained only for `complete`), and `queued`/`proposed` hold no bindings.
- Replace literal terminal filters with the shared `TERMINAL_ORDER_STATUSES` set.

## Evidence

- `src/farmbench/engine/scheduler/work-orders.ts:124-138,1558-1562,1724-1744`; `src/farmbench/engine/state/invariants.ts:836-860`; `src/farmbench/engine/observe-views.ts:36`; `src/farmbench/runner/phase-advance.ts:32-36`.
- `lat.md/scheduler.md#Work orders`.
- Runtime: not re-probed.
