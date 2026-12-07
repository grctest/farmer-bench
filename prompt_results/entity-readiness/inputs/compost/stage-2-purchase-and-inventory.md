# Stage 2: Purchase and inventory

Entity `compost`. Setup: seed 42 · current ruleset · "standard diversified farm" · 365 days · runtime **not re-probed**.

## Evidence matrix

| Gate | Finding | Class |
|---|---|---|
| Purchase | `order_input` sells `compost` at the catalog price; quantity must be a positive safe integer ([[../../../src/farmbench/engine/input-market.ts]]:616-622, 661). | source-verified |
| Cash once | Prepaid/cash then inventory/prepaid (input-market.ts:920-932, 1076-1092). | source-verified |
| Inventory | Delivery writes an `acre` lot with the order value (input-market.ts:1097-1112). | source-verified |
| Consumption | `consumeAmendmentInventory` matches `productId` and unit `acre`, pro-rates value, and requires the full requested acres to be covered ([[../../../src/farmbench/engine/soil-amendments.ts]]:113-155). | source-verified |
| Inventory requirement | The tool calls `applySoilAmendment` with **no** `requireInventory` and no `inventoryLotId` ([[../../../src/farmbench/tools/registry/soil-amendments.ts]]:34-39); with no lot it simply charges cash (soil-amendments.ts:279-300). | source-verified |
| Partial-lot edge | If an existing lot covers less than `field.acres`, `consumed` becomes `null` and the full cash price is charged while the lot stays stranded (soil-amendments.ts:154, 285-289). | source-verified |

## Findings

- **C-1 (Medium):** the application tool does not require or deliberately select inventory, so the purchase stage is bypassable and a partial lot can cause a double payment.
- **C-2 (Low):** the prior claim "catalog SKU never consumes inventory" is **not reproducible**; consumption is implemented when a valued lot exists.

## Stage verdict

**Partial.** Purchase works, but the inventory stage is not enforced on the application path.
