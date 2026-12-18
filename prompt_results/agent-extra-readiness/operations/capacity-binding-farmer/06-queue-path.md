# Stage 6 — Queue path: does a QUEUED order hold its place without spending seed?

**Verdict: WORKS.**

## Works

- `src/farmbench/engine/scheduler/work-orders.ts#queueWorkOrder` (`:786-804`) sets
  `status: 'queued'`, clears `machineId` (and both bindings when coming from `active`/`reserved`),
  stamps `pausedReason`, and keeps the full `effectData` including `seedSettled: false`. It mutates
  nothing about inventory or the ledger. `ALLOWED` (`:562-581`) permits `proposed→queued`,
  `reserved→queued`, `active→queued`.
- `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder` only consumes seed
  when `isBoundWorkOrder(result)` is true (`active`/`reserved`, `:102-111`, `:1661-1682`). A
  `QUEUED` result skips both the inventory consumption and `markPlantingSeedSettled` (`:1704-1716`),
  so seed remains on hand. The zoned path mirrors this (`:2188-2260`).
- `src/farmbench/engine/scheduler/index.ts#runScheduler` keeps short orders queued on capacity
  shortfall (`:1378-1403`, `CAPACITY_SHORTFALL` + `hire_contractor`) and on seed shortage
  (`:1465-1475`, `SEED_INVENTORY_SHORTFALL` + `order_input`), with one notice per order so a
  multi-day shortage does not flood state.
- Queue order is deterministic via `sortWorkOrders`; overdue bumps and auto-cancel live in
  `carry-over.ts` (`lat.md/scheduler.md#Carry-over and resume`). Auto-cancel of a *queued* order is
  seed-safe because no seed was consumed.

## Broken / missing for an AI agent

- A formerly **active** order that is preempted or paused back to `queued` keeps
  `effectData.seedSettled: true` and its consumed seed, which is correct for a later resumption but
  means the queue contains both "seed-paid" and "seed-unpaid" orders with no observation field to
  tell them apart (`observe.ts#WorkOrderObservation:1949-1972` omits `effectData`). The agent can
  only distinguish them via `get_work_orders` (raw orders, `registry/observe.ts:447-470`) and
  `input-market.ts#inputMarketObservation` alerts (`:1574-1621`, which correctly skip
  `seedSettled === true` at `:1584`).
- When `activateCropWorkOrderCore` queues a `DUE_SERVICE` order, the recovery hint
  (`schedule_maintenance`, carried by the verdict at `machine-capability.ts:253`) is dropped by the
  generic queue branch (`registry-work-orders.ts:2769-2783`). The agent sees a stuck queue row
  without the enabling tool.

## Fix

Add `seedSettlement: 'not_required' | 'pending' | 'settled'` to `WorkOrderObservation`, and forward
capability-reason enabling tools when queueing a capability refusal.
