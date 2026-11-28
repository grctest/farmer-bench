# Stage 4: Bulk inputs — input bulk-buyer farmer

## Stage verdict

Partially functional (source-verified), with Medium IB-03.

## Scope

`order_input` for fertilizer/chemicals: quantity aliases, supplier bulk discounts, stock caps, partial fills, delivery scheduling and prepaid/inventory settlement.

## Evidence matrix

| Gate | Current source | Evidence |
|---|---|---|
| Exposed | Single `order_input` registration | source-verified |
| Schema | `product`/`item`, `quantity`/`qty` aliases | source-verified |
| Reachable | Cash and stock caps | source-verified |
| Executed | `placeInputOrder`/`deliverDueInputOrders` | source-verified |
| Effective | `coop_standard` has tiers; `chemical_dealer`/`fuel_terminal` have empty `bulk_discounts` | source-verified |
| Observable | Quotes and discounts disclosed | source-verified |
| Settled | Prepaid cash posts | source-verified |
| Repeatable | Unique order/delivery ids | source-verified |

## Positive path

A coop bulk fertilizer order earns the published discount tier and delivers next morning.

## Negative / guard path

**IB-03:** bulk chemical or terminal fuel buys earn no discount because those policies publish empty tiers.

## Exact source citations

- src/farmbench/tools/registry/inputs.ts#inputsToolEntries
- src/farmbench/catalog/data/products/manifest.json#supplier_policies
- src/farmbench/engine/input-market.ts#bulkDiscountCents#placeInputOrder#INPUT_STOCK_CAPS

## Evidence labels

**source-verified** throughout; no **runtime-probed** claim.

## Stage-specific finding

- **IB-03 (Medium):** two suppliers have no bulk tiers.
