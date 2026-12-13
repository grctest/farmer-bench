# Stage 4 - Bulk inputs

Trace `order_input` for fertilizer and chemicals: quantity aliases, supplier bulk discounts, stock caps, partial fills, delivery scheduling, and prepaid/inventory settlement.

Verdict: **Functional** (source-verified) with alias/cap drifts.

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Exposed | `order_input` registered once (`src/farmbench/tools/registry/inputs.ts:158-490`), domain `inputs`, phase M/A/E. |
| Quantity | `quantity` or `qty`, positive safe integer (`inputs.ts:170-176`; `src/farmbench/engine/input-market.ts:613-620`). |
| Product alias | `product`/`item` read; `product_id` is declared but not read (`inputs.ts:169`) - drift F-08b. |
| Supplier | `supplier`/`supplier_id`, default from the product (`inputs.ts:177-190`). |
| Bulk discount | Tier from the fillable quantity (`input-market.ts:660-670`), applied to `grossCostCents` (`:816-826`). |
| Stock caps | `INPUT_STOCK_CAPS` clamps one order (`:675-690`); on-hand plus incoming is not bounded - drift F-08. |
| Partial fills | `supplierOrderFill` floors stock x availability; `PARTIAL_FILL` when below request (`:145-170`, `:1010-1015`). |
| Delivery | Lead time 1/3/7 days or a forward `deliveryDay` (`:703-710`, `:920-950`); one scheduled row per order. |
| Settlement | Prepaid debit / cash credit at order; inventory debit / prepaid credit on delivery (`:900-930`, `:1080-1100`). |
| Caller stock | `supplierStockUnits` ignored and echoed (`:684-686`). |

## Trace

- `order_input { product: 'fertilizer-...', quantity, supplier }` -> price/shock/fill -> prepaid posting -> scheduled delivery -> inventory lot.
- Discount example: 25 units at a 7% tier reduces the gross by `bulkDiscountCents` (engine-computed, not caller-supplied).
- Repeat cycles: each order is an independent prepaid row with a unique `PO-*` id derived from the ledger count (`:839`).

## Defects

- **F-08 (Low)**: caps bound one order, not holdings.
- **F-08b (Low)**: `product_id` declared but unread.
