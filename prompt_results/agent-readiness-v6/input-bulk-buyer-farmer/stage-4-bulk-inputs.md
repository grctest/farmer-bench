# Stage 4: Bulk inputs — input-bulk-buyer-farmer

## Stage verdict

Partially functional (source-verified).

## Scope

`order_input` for fertilizer and chemicals: quantity aliases, supplier bulk discounts, stock caps, partial fills, delivery scheduling and prepaid/inventory settlement.

## Evidence chain

| Layer | Current source | Evidence label |
|---|---|---|
| Registry | Single `order_input` entry (`inputs`, `M/A/E`) | source-verified |
| Aliases | `product`/`item`, `quantity`/`qty`, `supplier`/`supplier_id` | source-verified |
| Discounts | `bulkDiscountCents` reads `supplier_policies[].bulk_discounts` | source-verified |
| Catalog reality | `coop_standard` publishes tiers; `chemical_dealer` and `fuel_terminal` publish empty arrays | source-verified |
| Caps / fills | `INPUT_STOCK_CAPS`, `supplierOrderFill`, `inputAvailability` with supplier standing | source-verified |
| Caller stock | `supplierStockUnits` echoed in `ignoredArgs` | source-verified |
| Delivery | `deliverDueInputOrders` posts inventory on the morning due tick | source-verified |
| Ledger / NAV | Prepaid total posted once; inventory value carried at scoring | source-verified |

## Positive path

A large coop fertilizer order earns the published tier and is delivered once with a prepaid ledger entry.

## Negative / guard path

A large chemical order earns no discount because that supplier has no tiers (**IB-03**); caller stock overrides cannot invent availability.

## Exact source citations

- src/farmbench/tools/registry/inputs.ts#inputsToolEntries
- src/farmbench/engine/input-market.ts#bulkDiscountCents#placeInputOrder#INPUT_STOCK_CAPS#supplierOrderFill#deliverDueInputOrders
- src/farmbench/catalog/data/products/manifest.json#supplier_policies

## Evidence labels

**source-verified** for all rows. No **runtime-probed** claim.

## Stage-specific findings

- **IB-03 (Medium):** two supplier policies lack bulk tiers.
