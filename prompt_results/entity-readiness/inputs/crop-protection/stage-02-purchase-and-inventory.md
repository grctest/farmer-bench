# Stage 2 — Purchase and inventory

Result: **fully functional**. Gates: E pass · R pass · X pass · F pass · O pass · S pass · P pass. Evidence class: **source-verified**.

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| `order_input` is a single registered inputs-domain tool at order 51, phase M/A/E | `src/farmbench/tools/registry/inputs.ts#inputsToolEntries` (154–164) | source-verified |
| Product and supplier resolved from catalog; caller price never read | `inputs.ts` lines 167–184, `395–418` | source-verified |
| Positive safe-integer quantity required | `src/farmbench/engine/input-market.ts#placeInputOrder` (617–623) | source-verified |
| Catalog base price drives the quote; shocks/standing are state-derived | `input-market.ts` (662–813) | source-verified |
| Cash debited exactly once at order via balanced ledger posting | `input-market.ts#placeInputOrder` (921–933) | source-verified |
| Rejected purchase posts nothing (unchanged `state` returned) | `input-market.ts` (617–623, 695–704, 741–750, 814–838, 840–849) | source-verified |
| Lead time and `dueDay`/`etaTick` published | `input-market.ts` (655–660, 879–906, 996–997) | source-verified |
| Morning delivery mints inventory lot and reclassifies prepaid expense | `input-market.ts#deliverDueInputOrders` (1050–1109), called by `engine/market-system.ts` (987) | source-verified |

## Complete trace

- **Public tool/action and exact schema:** `order_input` / `action: order_input`, domain `inputs`, order 51, phase `M/A/E`, `inputActionSchema('order_input')`. Handler reads `product` or `item`, `quantity`/`qty`, optional `supplier`/`supplier_id`, `deliveryDay`/`delivery_day`, category-specific options. No price argument is declared or honoured.
- **Registration and availability:** one entry in `inputsToolEntries`, assembled into `TOOL_REGISTRY`; `TOOL_BY_NAME` duplicate guard (`registry.ts` 908–912); `availableToolsForState` applies phase `M/A/E` with no hidden farm prerequisite beyond a catalog.
- **Handler:** `inputs.ts#inputsToolEntries.invoke` (165–486) validates product/supplier from `context.catalog`, then delegates to `placeInputOrder`; supplier COD, rationing and ETA notices are layered on top without altering the single posting.
- **Engine mutation:** `placeInputOrder` posts `prepaid_expenses` debit / `cash` credit for `costCents`, sets `finance.cashCents` from `accountBalanceCents(ledger, 'cash')`, and appends one `ScheduledItemState` of kind `input_delivery` with `productId`, integer `quantity`, catalog `unit`, `inventoryLotId`, `amountCents` and due day. `deliverDueInputOrders` runs only in the morning phase and mints the lot with `inventory` debit / `prepaid_expenses` credit, throwing on a duplicate lot id.
- **Scheduler/Night caller:** morning system pass `market-system.ts` line 987 calls `deliverDueInputOrders`; `runTick` (`engine/tick.ts#runTick`) drives the phase clock. Cancellation is `cancel_input_order` (`inputs.ts` 489–511) → `cancelInputOrder` (`input-market.ts` 396+).
- **Persisted state and invariants:** `scheduled[]`, `inventory[]`, `finance.cashCents`, `ledger.postings`; `state/invariants.ts#assertStateInvariants` (127) and `state/invariants-extra.ts` (around 793) validate input-delivery seams and inventory rows.
- **Observation/alert:** result carries `dueDay`, `dueYearIndex`, `etaTick`, `costCents`, `unitPriceCents`, `priceIndexId`; `lat.md/tools.md#Observations` documents `pendingInputs` so an agent does not plant before arrival. Short fills raise `INPUT_ETA_REVISED`.
- **Ledger/NAV settlement:** `order_input` debits cash once; delivery moves prepaid to inventory. Inventory lots are subsequently valued into NAV by scoring; no second debit on delivery.
- **Exact source symbol:** `src/farmbench/tools/registry/inputs.ts#inputsToolEntries` → `src/farmbench/engine/input-market.ts#placeInputOrder` / `#deliverDueInputOrders`.
- **Evidence class:** source-verified.

## Rejection paths

`UNKNOWN_ID` (unknown product/supplier), `VALIDATION_ERROR` (quantity not a positive safe integer; wrong supplier category), `STOCK_OUT`, `INSUFFICIENT_FUNDS` (also surfaced as `COD_REQUIRED` under a low supplier rating), `PARTIAL_FILL`. Each returns the original `state` object on rejection, so nothing posts.
