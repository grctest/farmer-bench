# Stage 4 — Order creation

Question: does `createPlantingWorkOrder` register intent without consuming seed?

## What works

- **source-verified** `tools/registry-work-order-planting.ts#createPlantingWorkOrder`
  (registry-work-order-planting.ts:606) builds the order through `createOperationWorkOrder`
  and only then calls `maybeActivateCropWorkOrder(..., { requireRunnable: true })`
  (:1595-1598).
- **source-verified** seed is consumed only `if (context?.catalog !== undefined && isBoundWorkOrder(result) && !options.transplantBatch)`
  (:1598-1620), where `isBoundWorkOrder` requires `code === 'OK'` and
  `workOrderStatus` of `active` or `reserved` (:106-110). The comment states the rule:
  "Seed leaves inventory only once the order holds a real machine/operator slot."
- **source-verified** the inventory pre-check `requireSeedInventoryForPlantOrder` runs before
  activation but does not mutate state (input-market.ts:1421-1487).

## Gaps

None found in the creation path: a proposal that fails activation returns the original state
(`{ ...proposed, state }`).

## Fix

None.
