# Stage 2: Ordering — seed-supply-refuge-farmer

## Stage verdict

Partially functional (source-verified).

## Scope

`order_input` and `cancel_input_order`: product/item and quantity/qty aliases, supplier/variety selection, delivery timing, full prepaid total, seed deposit/restocking share, partial fills and refunds.

## Evidence chain

| Layer | Current source | Evidence label |
|---|---|---|
| Registry | `order_input` (`inputs`, `M/A/E`, order ~51) and `cancel_input_order` single entries | source-verified |
| Aliases | `product`/`item`, `quantity`/`qty`, `supplier`/`supplier_id`, `orderId`/`order_id`/`order` | source-verified |
| Price authority | Catalog base price, supplier standing, macro/shock quoter and bulk tier; no caller price | source-verified |
| Stock | `INPUT_STOCK_CAPS` per category; caller `supplierStockUnits` is captured in `ignoredArgs` and ignored | source-verified |
| Fill / ETA | `supplierOrderFill` and `deliverDueInputOrders` schedule next-morning arrival with due day/tick | source-verified |
| Seed economics | `seedOrderDepositCents` derives non-refundable share; cancellation refunds prepaid less deposit | source-verified |
| Ledger | Prepaid total posted once to ledger/cash; cancellation posts a specific refund | source-verified |
| Guard paths | `UNKNOWN_ID`, `VALIDATION_ERROR`, `STOCK_OUT`/partial fill with reasons | source-verified |

## Positive path

An early seed order is priced from catalog truth, partially filled against the cap if needed, prepaid in full and delivered next morning.

## Negative / guard path

A caller-supplied stock position no longer forces `STOCK_OUT`; prior SS-04 is **closed**. Quantity must be positive and finite; invalid values are rejected before posting.

## Exact source citations

- src/farmbench/tools/registry/inputs.ts#inputsToolEntries
- src/farmbench/engine/input-market.ts#placeInputOrder#supplierOrderFill#seedOrderDepositCents#INPUT_STOCK_CAPS#deliverDueInputOrders#cancelInputOrder
- src/farmbench/engine/ledger.ts#postLedgerEntry

## Evidence labels

**source-verified** for all rows. No **runtime-probed** claim.

## Stage-specific findings

None open at this stage.
