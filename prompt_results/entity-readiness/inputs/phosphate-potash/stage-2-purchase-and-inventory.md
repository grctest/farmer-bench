# Stage 2: Purchase and inventory

Entity `fertilizer-p2o5` / `fertilizer-k2o`. Setup: seed 42 · current ruleset · "standard diversified farm" · 365 days · runtime **not re-probed**.

## Evidence matrix

| Gate | Finding | Class |
|---|---|---|
| Exposed | `order_input` reads `product|item`, `quantity|qty` ([[../../../src/farmbench/tools/registry/inputs.ts]]:155-190). | source-verified |
| Executed | `placeInputOrder` requires a positive safe-integer quantity ([[../../../src/farmbench/engine/input-market.ts]]:616-622) and prices from the catalog (input-market.ts:661). | source-verified |
| Cash once | Prepaid debit / cash credit at order (input-market.ts:920-932); inventory debit / prepaid credit at delivery (input-market.ts:1076-1092). | source-verified |
| Inventory | Delivery writes one lot with the product unit and order value (input-market.ts:1097-1112). | source-verified |
| Lead time | 1/7/3 days by supplier delivery mode (input-market.ts:654-659). | source-verified |
| Rejection | Insufficient cash and stock refusals return before any ledger write (input-market.ts:694-750, 839-848). | source-verified |
| Reservation | Open P/K orders reserve `acres × rate` lb against the lots ([[../../../src/farmbench/tools/registry-work-orders.ts]]:1603-1629). | source-verified |

## Stage verdict

**Pass.** Purchase debits cash once, integer lb units arrive in inventory after the lead time, and rejections post nothing.
