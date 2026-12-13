# Stage 2 - Purchase

Each purchase must post one expense and create a uniquely identified mineral lot.

**Verdict: Fully functional (source-verified).**

## Evidence matrix

| Gate | Status | Evidence class | Exact source evidence |
| --- | --- | --- | --- |
| Both SKUs purchasable | Pass | source-verified | `feed.json` gives both `supplier_id: "coop_standard"`; `order_input` resolves it (`src/farmbench/tools/registry/inputs.ts:179-186`) |
| Supplier offers the category | Pass | source-verified | `src/farmbench/engine/input-market.ts:623-633` checks `supplier.product_categories.includes('feed')` |
| One cash movement | Pass | source-verified | One posting: `prepaid_expenses` debit / `cash` credit (`input-market.ts:833-846`) |
| Expense reaches the P&L | Pass at consumption | source-verified | Delivery is `inventory`/`prepaid_expenses` (`input-market.ts:1076-1092`); `feed` expense posts when consumed (`src/farmbench/engine/livestock-tick.ts:682-704`) |
| Unique lot id | Pass | source-verified | `inventoryLotId = L-${orderId}` from the ledger sequence (`input-market.ts:812-813`), minted once at delivery (`:1097-1114`) |
| Quantity honoured | Pass | source-verified | Scheduled quantity/unit are copied to the lot (`input-market.ts:910-916`, `1099-1111`) |

## Full trace

- **Public tool:** `order_input`.
- **Handler:** `src/farmbench/tools/registry/inputs.ts:165-455+` -> `placeInputOrder`.
- **Mutation:** `scheduled[]` gains an `input_delivery`; cash falls (`input-market.ts:833-914`); `deliverDueInputOrders` appends the lot (`:1048-1132`).
- **Night caller:** none; delivery runs on the Morning tick.
- **Observation:** `pendingInputs` and the input-market readouts.
- **Ledger effect:** `prepaid_expenses`/`cash`, then `inventory`/`prepaid_expenses`.
- **Source symbols:** `placeInputOrder`, `deliverDueInputOrders`.
- **Evidence class:** source-verified.

## Analysis

Both minerals are ordinary catalog feed inputs with a named supplier, so the purchase path needs no caller workaround (unlike `tmr-ration`). The only caveat is the same asset-chain nuance as any input: cash leaves at order time and the expense is recognized on consumption, so "one expense" is true of the economic life of the lot rather than of the purchase call itself.

## Stage findings

None.
