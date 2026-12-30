# 04 Order creation

**Question:** does `createPlantingWorkOrder` register intent without consuming seed?

**Contracts:** `lat.md/scheduler.md#Work orders` ("Planting orders carry seed requirements into dispatch... consumes matching seed and posts its expense exactly once when a queued order first binds"), `lat.md/tool-domains.md#Work-order tools`.

## What works

- `createPlantingWorkOrder`
  (`src/farmbench/tools/registry-work-order-planting.ts:668`) validates the
  request (field, crop, seed rate, frost, plant-back, rotation, seed inventory)
  and builds a `WorkOrderState` via `createOperationWorkOrder`. It does **not**
  touch inventory or the ledger while building the proposal.
- Seed only leaves inventory after the order is bound:
  - the handler checks `isBoundWorkOrder(result)` (status `active`/`reserved`,
    `registry-work-order-planting.ts:110`) before calling
    `consumeSeedInventoryForPlantOrder` (~1731) and
    `postPlantingSeedExpense` (~1775);
  - a `QUEUED` order therefore keeps its seed (`seedInventoryRequired: true`,
    `seedSettlementRequired: true` in `WorkOrderEffectData`, with
    `seedSettled` unset).
- Creation is one transaction: if the inventory gate fails
  (`requireSeedInventoryForPlantOrder`, ~1676 and ~2241), the function returns
  the original state and no work order is persisted.
- Both the legacy whole-field path and the zoned path
  (`registry-work-order-planting.ts` ~2185-2320) share the same gate and
  settlement order.

## Evidence from the seed-1 probe

`probes/probe-binding-seed.seed1.ts`:

- Scenario A (`plant_field` on a free farm, no implement configured):
  `code: QUEUED`, `workOrderStatus: queued`, seed before/after 3600 → 3600;
  `seedUntouchedByQueue: true`.
- Scenario C (owner held by a till order): `plant_field` → `QUEUED`, seed
  3600 → 3600 while queued.
- Scenario B (implement configured, operator free): the same call binds
  immediately (`status: active`) and consumes seed once (`3600 → 0`), with a
  balancing `Crop seed expense` posting.

## What is broken or missing

- **Wrong queue reason (F2):** when the farm has free crew and machines but no
  configured implement attachment, `plant_field` returns
  `queuedReason: 'phase_capacity'` and `enablingTool: 'activate_work_order'`.
  The true cause is `NO_CAPABLE_EQUIPMENT`; the advice is a no-op (see
  [05](05-activation-gate.md)).
- **Dropped attachment argument (F3):** the public `plant_field` description
  says "Pass machine_id and operator to bind exactly those resources", but it
  does not say an implement must be attached, and a caller-supplied
  `attachmentId` is not forwarded to `activateOperationWorkOrder` (probe D →
  `NO_CAPABLE_EQUIPMENT`).
- **Seed order partial fill (F4):** `order_input` fills a seed order at the
  supplier standing factor — a neutral supplier record yields the published 0.9
  (`supplierStandingFactor = supplierScore / 100`,
  `src/farmbench/engine/input-market.ts` ~680-696): a 3600 lb request delivered
  3240 lb (`PARTIAL_FILL`), and `plant_field` then refused with
  `INSUFFICIENT_INVENTORY` (`requiredQuantity: 3600, availableQuantity: 3240`),
  registering no work order. The tool description does not warn about the
  reputation-scaled fill.

## Verdict

**Works for seed neutrality; agent-facing defects in queue reason, attachment
binding and seed fill.** `source-verified`, `runtime-probed`.

