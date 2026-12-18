# Stage 4 — Order creation: is `createPlantingWorkOrder` seed-neutral?

**Verdict: WORKS.** Creation registers intent and validates seed availability without deducting
it.

## Works

`src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder` (`:661`):

- validates field, crop, variety, booking, trafficability and frost (`:671-1567`);
- builds `plantEffect` with `seedSettlementRequired`, `seedInventoryRequired`, `seedExpenseCents`
  and `seedFrostGated` metadata but **no seed consumption** (`:1568-1590`);
- calls `createOperationWorkOrder(state, 'plant', ..., plantEffect, catalog)` to persist a
  `proposed` order (`:1591-1597`); on any rejection returns the **original** `state` (`:1600`);
- checks seed availability with `requireSeedInventoryForPlantOrder` (`:1613-1617`) — a gate
  only. `input-market.ts#requireSeedInventoryForPlantOrder` (`:1421-1483`) returns
  `INSUFFICIENT_INVENTORY` with `enablingTool: order_input` without mutating state.
- For the zoned path the same fields are stamped at `:2124-2127` before activation at `:2183`.

**Live caller chain:** `registry/field-work.ts#fieldWorkToolEntries` `:363` →
`createPlantingWorkOrder`; `registry/crop-animal-expansion.ts:949` → same. `lat.md/scheduler.md#Work orders`
documents that both planting paths persist settlement terms in `WorkOrderEffectData`.

## Broken / missing for an AI agent

- None in the creation step itself. One caveat: `seedInventoryRequired` is true only when a catalog
  is supplied **or** `seedInventoryConsumed !== null` (`:1572-1574`); a catalog-less direct caller
  can create an order that later fails seed settlement in the scheduler. Model/dispatcher runs
  always supply the catalog, so this is a library-only edge, not a public-tool defect.
- The agent sees the gate result but the work-order observation
  (`observe.ts#WorkOrderObservation`, `:1949-1972`) omits `effectData`/`seedSettled`; agent must
  use `get_work_orders` (which returns raw orders, `registry/observe.ts:447-470`) to watch seed
  status.

## Fix

No fix needed for seed-neutrality. Optionally include a `seedSettlement` readout
(`required`/`settled`/`pending`) in `WorkOrderObservation` so an agent can perform the
"creation vs activation" inventory check from the compact observation alone.
