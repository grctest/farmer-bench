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
| Application consumes inventory? | `registry/soil-amendments.ts:34-39` calls `applySoilAmendment` with **no** `requireInventory`/`inventoryLotId` | source-verified |

## Trace

1. `order_input {product:"biochar", quantity:N}` resolves the catalog row and supplier, charges `prepaid_expenses`/`cash`, and schedules an `input_delivery` with `inventoryLotId`.
2. `deliverDueInputOrders` moves the prepaid amount into `inventory` at the due morning tick.
3. `apply_soil_amendment` calls `applySoilAmendment(state, fieldId, amendmentId, clock)` with default options. `consumeAmendmentInventory` runs but `consumed` is accepted only when `valueCents > 0 || requireInventory === true` (`soil-amendments.ts:285-289`); since `requireInventory` is never passed, the tool **always** takes the cash branch (`:293-300`, `:328-351`).

## Assessment

Purchase itself is correct and at-most-once. But the purchased biochar lot is never consumed by the only application tool; the agent is charged cash again on application. This is finding **BC-01 (High)**. There is no public path that applies from inventory for amendments.

Stage verdict: purchase **fully functional**; inventory→application **not functional**.
