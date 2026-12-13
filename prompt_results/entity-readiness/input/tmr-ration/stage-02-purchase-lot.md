# Stage 2 - Purchase and lot

A purchase must post one cash expense and create a uniquely identified feed lot with the documented quantity.

**Verdict: Partial.**

## Evidence matrix

| Gate | Status | Evidence class | Exact source evidence |
| --- | --- | --- | --- |
| Reachable purchase | Partial | source-verified | `order_input` needs a supplier; `feed.json` leaves `supplier_id: null`, so the caller must name one (`src/farmbench/tools/registry/inputs.ts:179-186`). With `supplier: "coop_standard"` the category check passes (`src/farmbench/engine/input-market.ts:623-633`) |
| Cash leaves once | Pass | source-verified | One `postLedgerEntry` on order: debit `prepaid_expenses`, credit `cash` (`src/farmbench/engine/input-market.ts:833-846`) |
| Expense posting | Partial | source-verified | The order is an asset swap, not an expense; `feed` expense posts only when the herd consumes reserve on Night: debit `feed`, credit `inventory` (`src/farmbench/engine/livestock-tick.ts:682-704`) |
| Delivery creates a real lot | Pass | source-verified | `deliverDueInputOrders` mints `L-PO-...` with product, quantity, unit and value, and removes the scheduled item (`src/farmbench/engine/input-market.ts:1048-1132`) |
| Unique lot id | Pass (bounded) | source-verified | Purchase lot id is `L-${orderId}` from the ledger length (`input-market.ts:812-813`); mixed lot id is `TMR-${year}-${day}-${ledger.postings.length + 1}` (`inputs.ts:1105`) |
| Documented quantity | Pass | source-verified | Delivered quantity is the fulfilled order quantity (`input-market.ts:910-916`, `1099-1111`); mixed quantity is `Math.round(totalKg)` of integer component kg (`inputs.ts:1108-1109`) |
| Mixed lot value is transferred, not minted | Pass | source-verified | `totalValueCents` is the sum of the consumed component values (`inputs.ts:698-744`, `1090-1103`, `1111`) |

## Full trace

- **Public tool:** `order_input` (`inputs`, phase `M/A/E`) and `mix_tmr` (`inputs`, phase `M/A/E`).
- **Handler:** `order_input` invoke (`src/farmbench/tools/registry/inputs.ts:165-455+`) calling `placeInputOrder`; `mix_tmr` invoke (`inputs.ts:657-1192`).
- **Mutation:** `scheduled[]` gains an `input_delivery` and `finance.cashCents` falls by the order cost (`input-market.ts:833-914`); `deliverDueInputOrders` appends the inventory lot on the next morning (`input-market.ts:1097-1114`). `mix_tmr` removes component kg from four lots and appends one `tmr-ration` lot with `components` and `tmrMix` (`inputs.ts:1083-1134`).
- **Night caller:** feed consumption and its expense posting run in `src/farmbench/engine/livestock-tick.ts` (`finalizeHerdTick`, `682-704`); no Night pass receives TMR orders.
- **Observation:** mixed lots surface through `tmrMixing` (`src/farmbench/engine/observe.ts:3350-3375`); pending input orders through `pendingInputs` (`src/farmbench/engine/observe.ts#buildObservation`, documented in `lat.md/tools.md`).
- **Ledger effect:** order `prepaid_expenses`/`cash`; delivery `inventory`/`prepaid_expenses`; consumption `feed`/`inventory`.
- **Source symbols:** `placeInputOrder`, `deliverDueInputOrders`, `inputDeliveryEtaTick`, `mix_tmr` invoke.
- **Evidence class:** source-verified.

## Analysis

The lot side is solid: purchase and mixing both end in an inventory lot with a stable id, and mixing preserves value rather than minting it. The purchase leg is only reachable through a supplier the catalog does not name, and the brief's "one cash expense" is really a three-step asset chain (cash -> prepaid -> inventory -> feed expense). That is defensible accounting, but it means a source-only audit cannot claim a purchase debits feed expense directly. A mixed lot also requires a delivered, serviceable `tmr_mixer` wagon, so mixing is gated on equipment capacity, not just cash.

## Stage findings

- **TMR-03 (Medium):** the purchased SKU has no catalog supplier; purchase depends on a caller-named supplier (see stage 1).
