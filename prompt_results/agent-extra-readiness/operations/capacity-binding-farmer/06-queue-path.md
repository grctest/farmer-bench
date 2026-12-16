# Stage 6 — Queue path

Question: does a QUEUED order hold its place without spending seed?

## What works

- **source-verified** when activation saturates, the order becomes `queued` via
  `queueWorkOrder(order, 'phase_capacity')` and the envelope is still `OK`, so
  `isBoundWorkOrder` is false (`workOrderStatus` is `queued`) and the planting tool skips
  `consumeSeedInventoryForPlantOrder` (registry-work-order-planting.ts:1598-1620).
- **source-verified** the queued order keeps `fieldId`, `operation`, `effectData` (including
  `seedUnits`, `seedLotId`, `seedExpenseCents`, `seedSettlementRequired`) so the scheduler can
  settle later (`scheduler/work-orders.ts:174-181`).
- **source-verified** the scheduler consumes seed when it later activates a queued plant order:
  `engine/scheduler/index.ts:1440-1510` (`planting.seedSettlementRequired === true && planting.seedSettled !== true`),
  and it keeps the order queued with `SEED_INVENTORY_SHORTFALL` if the seed is gone.
- **source-verified** the id is recorded in `inputMarketSeedConsumption.workOrderIds`, so a
  retry returns `ALREADY_CONSUMED` (input-market.ts:1496-1510).

## Gaps

- Queue auto-cancel (stale pause TTL, overdue window) can discard a queued seed order without
  a seed consequence, which is correct only because the seed was never consumed.

## Fix

None.
