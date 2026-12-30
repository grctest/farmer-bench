# Stage 02 — Purchase and inventory

**Stage verdict: functional (source-verified).** `order_input` accepts the
catalog `compost` product, debits cash once, delivers integer acre-units to
inventory on the next morning tick, and rejects a failed purchase without
posting. Applying from inventory consumes whole lots only (C-5, see stage 03).

## Evidence matrix

| Gate | Result | Evidence class | Source |
|---|---|---|---|
| Purchase tool exposed and reachable | pass | source-verified | `order_input` (`tools/registry/inputs.ts:155-…`, domain `inputs`, phase `M/A/E`) |
| Quantity is a positive safe integer | pass | source-verified | `placeInputOrder` (`engine/input-market.ts:595-625`) |
| Supplier offers `soil_amendment` | pass | source-verified | `manifest.json` `coop_standard.product_categories` includes `soil_amendment` |
| Price is catalog/state-derived (index, standing, bulk discount) | pass | source-verified | `placeInputOrder` (`input-market.ts:661-812`) |
| Unit comes from the catalog row (`acre`) | pass | source-verified | `scheduled.unit = product.base_price.unit` (`input-market.ts:914`), delivered lot copies it |
| Lead time enforced (`next_morning` = 1 day) | pass | source-verified | `leadDays` (`:651-657`) and delivery loop (`:888-893`) |
| Cash debited exactly once (prepaid → inventory) | pass | source-verified | `postLedgerEntry` debit `prepaid_expenses` / credit `cash` (`:928-941`); delivery debit `inventory` / credit `prepaid_expenses` (`:1081-1092`) |
| Delivery creates inventory lot with integer quantity | pass | source-verified | `deliverDueInputOrders` (`:1049-1125`), called from `market-system.ts:1008` in the morning tick |
| Rejected purchase posts nothing | pass | source-verified | validation, stock-out, strike and `INSUFFICIENT_FUNDS` returns precede `postLedgerEntry` (`input-market.ts:616-870`) |
| Capacity / stock cap | pass | source-verified | `INPUT_STOCK_CAPS.soil_amendment = 500` (`:282`) |
| Purchase → apply consumes inventory | partial | source-verified | full-cover lots are consumed (`soil-amendments.ts:113-152`); partial lots are ignored (C-5) |

## End-to-end trace

- **Public tool:** `order_input` (order 51, domain `inputs`, phase `M/A/E`),
  hand-written `inputSchema: inputActionSchema('order_input')`; reads `product`
  or `item`, `quantity` or `qty`.
- **Handler:** looks up product in `context.catalog.products.products`
  (`inputs.ts:171-173`), resolves supplier, then calls `placeInputOrder`
  (`inputs.ts:395-403`).
- **Engine mutation:** `scheduled` item (`kind: 'input_delivery'`) carrying
  `quantity`, `unit: 'acre'`, `inventoryLotId = L-<orderId>`, `dueDay`,
  `dueYearIndex`.
- **Scheduler/Night caller:** `deliverDueInputOrders` is called by the market
  system (`engine/market-system.ts:1008`) on the morning tick when
  `clock.phase === 'morning'`.
- **Persisted state:** `state.scheduled` then
  `state.inventory[] = { id: 'L-<orderId>', productId: 'compost', quantity,
  unit: 'acre', valueCents }`.
- **Ledger/NAV:** cash ↓ at order, prepaid ↓ / inventory ↑ at delivery; NAV
  includes the inventory lot at book value (`scoring.ts:852-853`).
- **Observation:** `get_inventory` (`registry/observe.ts:478-502`) lists lots;
  `get_observation` surfaces the open `input_delivery` scheduled item as a
  deadline (`observe-views.ts` scheduled deadlines).
- **Invariants:** `assertScheduledItems` validates scheduled deliveries; ledger
  cash must equal `finance.cashCents` (`invariants.ts#assertSummaryInvariants`).

## Notes

- `supplierStockUnits` is echoed in `ignoredArgs` when supplied
  (`input-market.ts:681-682`), preserving the honesty rule.
- Stock-out / strike / partial-fill codes are registered and specific;
  `PARTIAL_FILL` is an accepted code.
- A purchase ordered on day 365 rolls to day 1 of the next year
  (`:888-893`), so a season-boundary order is not stranded.
- Partial lots require the C-5 fix to fuse with cash at application time.
- Runtime path not probed.

