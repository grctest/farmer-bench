# Stage 2 - Ordering

Trace `order_input` and `cancel_input_order`: product/item and quantity aliases, supplier and variety selection, delivery timing, full prepaid total, seed deposit/restocking share, partial fills, and refunds.

Verdict: **Functional** (source-verified) with two schema drifts.

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Exposed | `order_input` (`src/farmbench/tools/registry/inputs.ts:158-490`) and `cancel_input_order` (`inputs.ts:492-...`) registered once, domain `inputs`, phase `M/A/E`. | source-verified |
| Aliases | `product|item`; `quantity|qty`; `supplier|supplier_id`; `variety|varietyId|variety_id`; `deliveryDay|delivery_day|deliverDay`; `savedSeed|saved_seed|farmSaved`; `germTested|germ_tested`; `traitLicensed|trait_licensed`; `refugeAcres|refuge_acres|refuge`; `refugeTotalAcres|refuge_total_acres|totalAcres|total_acres` (`inputs.ts:169-293`). `product_id` is declared but not read (S-04). | source-verified |
| Reachable | A known catalog product and supplier; cash for the prepaid total; a COD gate for low credit ratings returns `COD_REQUIRED` (`inputs.ts:377-400`). | source-verified |
| Executed | `src/farmbench/engine/input-market.ts#placeInputOrder` (`input-market.ts:595-1046`): positive safe-integer quantity, supplier category check, seed refuge gate, seeded stock-out/strike/shock/rationing, macro price, standing multiplier, bulk tier, saved-seed share, cash check, seed-lot minting, forward delivery or lead-time scheduling, prepaid ledger posting. | source-verified |
| Effective | Delivery is a Morning pass: `deliverDueInputOrders` (`:1048-1120`) moves `prepaid_expenses` to `inventory` and creates the lot exactly once (it throws on a duplicate lot id). Seeded consumption is one-time at work-order binding (`requireSeedInventoryForPlantOrder`/`consumeSeedInventoryForPlantOrder` callers in `src/farmbench/tools/registry-work-order-planting.ts:1540-1610`). | source-verified |
| Observable | Order data returns the scheduled row, ETA tick, unit price, gross, discount, cost, standing delta, requested/fulfilled quantities and rationing; a short fill adds an `INPUT_ETA_REVISED` notice (`inputs.ts:430-470`). | source-verified |
| Settled | Prepaid debit / cash credit at order time (`input-market.ts:900-930`); on delivery inventory debit / prepaid credit (`:1080-1100`); cancellation refunds prepaid less the seed restocking fee and files a notice (`:390-490`). | source-verified |
| Partial fill | `supplierOrderFill` floors `min(stock, quantity) * availability/100`; code `PARTIAL_FILL` when below the request (`:145-170`, `:1010-1015`). | source-verified |
| Refunds | `cancelInputOrder` refunds `amount - fee` where the seed fee is the deposit share; other categories refund in full (`:404-455`). | source-verified |

## Trace

- `order_input` -> `placeInputOrder` -> scheduled `input_delivery` + prepaid posting; `deliverDueInputOrders` on Morning -> inventory lot.
- Deposit: `seedOrderDepositCents` (10% of a seed order) is the non-refundable piece inside the prepaid total; cancellation keeps it (`input-market.ts:314-326`).
- Variety: the product is re-keyed to `seedProductIdForVariety(...)`, its price premium adjusted, and availability checked before ordering (`inputs.ts:193-262`).
- Caller stock position: `supplierStockUnits` is accepted but ignored and echoed (`input-market.ts:684-686`) - S-05.
- Order id: `PO-${ledger.postings.length + 1}` (`:839`), unique in practice but not a persisted sequence (S-08).

## Defects

- **S-04 (Low)**: `product_id` is declared in the surface but the handler reads only `product`/`item`.
- **S-05 (Low)**: `supplierStockUnits`/`supplierStock` are classified honoured yet ignored and echoed.
- **S-08 (Low)**: order ids derive from ledger posting count rather than a stored sequence.
