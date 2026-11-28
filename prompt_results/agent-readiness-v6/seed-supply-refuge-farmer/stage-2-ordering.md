# Stage 2: Ordering — seed-supply and refuge farmer

## Stage verdict

Fully functional (source-verified); prior SS-04 closed.

## Scope

`order_input` and `cancel_input_order`: product/item and quantity aliases, supplier/variety selection, delivery timing, full prepaid total, seed deposit/restocking share, partial fills and refunds.

## Evidence matrix

| Gate | Current source | Evidence |
|---|---|---|
| Exposed | Single `order_input` and `cancel_input_order` registrations | source-verified |
| Schema | `product`/`item`, `quantity`/`qty`, supplier/variety/delivery/refuge args | source-verified |
| Reachable | Cash for prepaid total | source-verified |
| Executed | `placeInputOrder` posts cash and records a delivery | source-verified |
| Effective | `supplierOrderFill` partial fills; `seedOrderDepositCents` deposit; refunds on cancellation; caller stock overrides ignored | source-verified |
| Observable | Quotes and order state published | source-verified |
| Settled | Prepaid cash/ledger; `deliverDueInputOrders` next morning | source-verified |
| Repeatable | Unique order ids; cancel/reorder cycle | source-verified |

## Positive path

An early prepaid order fills partially, posts the full total and delivers next morning with a deposit/restocking split.

## Negative / guard path

Invalid product, insufficient cash or cap exhaustion return specific codes; no caller-supplied stock position changes the fill.

## Exact source citations

- src/farmbench/tools/registry/inputs.ts#inputsToolEntries
- src/farmbench/engine/input-market.ts#placeInputOrder#supplierOrderFill#seedOrderDepositCents#deliverDueInputOrders

## Evidence labels

**source-verified** throughout; no **runtime-probed** claim.
