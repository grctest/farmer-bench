# Stage 6 - Queue path

Does a QUEUED order hold its place without spending seed?

## What works

- The seeding tool treats only `active`/`reserved` as bound: `isBoundWorkOrder` returns true only for `workOrderStatus` `active` or `reserved` (`src/farmbench/tools/registry-work-order-planting.ts:106-110`). A QUEUED activation result skips both inventory consumption and expense posting (`:1655-1665`).
- The scheduler's settlement runs after `reserveWorkOrder` + `activateWorkOrder` succeed (`src/farmbench/engine/scheduler/index.ts:1392-1475`). A queued order is not dispatched, so no seed moves.
- If seed is short at dispatch, the order stays queued and an alert names the recovery action: `SEED_INVENTORY_SHORTFALL` with `enablingTool: 'order_input'` (`scheduler/index.ts:1417-1446`), mirrored in the observation's `inputMarket.seedShortageAlerts` for active-but-unsettled plant orders (`src/farmbench/engine/input-market.ts:1571-1625`).
- A queued order keeps its position and can be auto-cancelled by the stale/overdue policies without stranding seed (`src/farmbench/engine/scheduler/index.ts:2285-2350`); the planting tool's comment records exactly that intent (`registry-work-order-planting.ts:1592-1595`).
- Queue transitions use the lifecycle authority (`queueWorkOrder`, `src/farmbench/engine/scheduler/work-orders.ts:774-792`).

## What is broken or missing

- The queue reason is not surfaced uniformly: `queueWorkOrder(order, 'phase_capacity')` stores it in `pausedReason`, but the observation's work-order slice shows `pausedReason` without a machine-readable queue-cause enum or the enabling phase boundary (the activation data carries `enablingTool: 'end_phase'` only on the first response, `registry-work-order-activation.ts:1063-1067`). An agent looking later at a queued order sees prose.
- Two queued planting orders can both pass the creation seed gate against the same seed lot; only the first binding consumes it, and the second stalls with a shortfall alert. That is safe (no double spend) but not planned against.

## How to fix

- Add a `queueReason` enum (`phase_capacity`, `seed_shortfall`, `truck_slots`, `overdue_pause`, ...) and `enablingTool` to `WorkOrderObservation`.
- Optionally reserve seed against queued orders (soft reservation) so queue admission cannot oversubscribe the same seed lot.

## Evidence

- `src/farmbench/tools/registry-work-order-planting.ts:106-110,1592-1665`; `src/farmbench/engine/scheduler/index.ts:1392-1475,2285-2350`; `src/farmbench/engine/input-market.ts:1571-1625`; `src/farmbench/tools/registry-work-order-activation.ts:1063-1067`; `src/farmbench/engine/scheduler/work-orders.ts:774-792`.
- `lat.md/scheduler.md#Capacity`; `lat.md/scheduler.md#Work orders`.
- Runtime: not re-probed.
