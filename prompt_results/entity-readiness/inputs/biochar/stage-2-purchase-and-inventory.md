# Stage 2 — Purchase and inventory

Goal: purchasing `biochar` debits cash once, adds integer units to input inventory, honours lead time, and a rejected purchase posts nothing.

## Evidence matrix

| Item | Symbol (file:line) | Evidence |
|---|---|---|
| Purchase tool | `src/farmbench/tools/registry/inputs.ts:158-488` `order_input` | source-verified |
| Order handler | `src/farmbench/engine/input-market.ts:595-1023` `placeInputOrder` | source-verified |
| Quantity must be positive safe integer | `input-market.ts:616-622` | source-verified |
| Catalog product/supplier resolution | `inputs.ts:173-186`; `input-market.ts:623-633` | source-verified |
| Lead time (next-morning = 1 day) | `input-market.ts:654-659`, `:897-905` | source-verified |
| Cash debited once (prepaid) | `input-market.ts:920-932` `postLedgerEntry` debit prepaid, credit cash | source-verified |
| Inventory arrives on delivery tick | `input-market.ts:1048-1099` `deliverDueInputOrders` debit inventory / credit prepaid | source-verified |
| Insufficient funds posts nothing | `input-market.ts:839-848` returns before ledger | source-verified |
| Application consumes inventory? | Yes for a full-coverage lot: `consumeAmendmentInventory` (`soil-amendments.ts:113-155`) is used when the lot value is positive (`:279-289`). The handler passes **no** `requireInventory`/`inventoryLotId` (`registry/soil-amendments.ts:34-39`), so a partial lot is ignored and `MISSING_INVENTORY` is unreachable | source-verified (enhancement pass) |

## Trace

1. `order_input {product:"biochar", quantity:N}` resolves the catalog row and supplier, charges `prepaid_expenses`/`cash`, and schedules an `input_delivery` with `inventoryLotId`.
2. `deliverDueInputOrders` moves the prepaid amount into `inventory` at the due morning tick.
3. `apply_soil_amendment` calls `applySoilAmendment(state, fieldId, amendmentId, clock)` with default options. `consumeAmendmentInventory` (`:113-155`) returns the consumed value whenever a matching `acre` lot covers `field.acres`, and `consumed` is accepted when `valueCents > 0` (`:285-289`), so a delivered full lot is consumed and only the over-application penalty is charged in cash (`:293-300`, `:328-351`). A lot that covers less than the field is left untouched and the full cash price is charged (`:154`). `MISSING_INVENTORY` (`:290-292`) is unreachable because the tool never passes `requireInventory`.

## Assessment

Purchase itself is correct and at-most-once. A full-coverage lot is consumed by the application tool; the remaining defects are the ignored partial lot and the implicit inventory-vs-cash choice (**NEW-01, Medium**). The original **BC-01 ("never consumed", High)** is invalidated as stated. See also **BC-02** (dead profile price).

Stage verdict: purchase **fully functional**; inventory→application **partially functional** (full lots work, partial lots are stranded).
