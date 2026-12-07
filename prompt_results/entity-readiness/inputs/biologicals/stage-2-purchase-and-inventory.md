# Stage 2 — Purchase and inventory

Goal: buying a biological debits cash once, adds integer acre-units, honours lead time; a rejected order posts nothing.

## Evidence matrix

| Item | Symbol (file:line) | Evidence |
|---|---|---|
| Purchase tool | `order_input` (`registry/inputs.ts:158-488`) | source-verified |
| Order engine | `input-market.ts:595-1023` `placeInputOrder` | source-verified |
| Integer quantity required | `input-market.ts:616-622` | source-verified |
| Cash posted once | `input-market.ts:920-932` | source-verified |
| Delivery to inventory | `input-market.ts:1048-1099` | source-verified |
| Rejected purchase leaves state | `input-market.ts:839-848` | source-verified |
| Apply consumes inventory? | `registry/soil-amendments.ts:34-39` (no `requireInventory`) | source-verified |

## Trace

Orders charge `prepaid_expenses`/`cash` and arrive on the due morning tick into `inventory` with unit `acre`. `apply_soil_amendment` ignores those lots and charges cash again (`soil-amendments.ts:285-300`).

## Assessment

Purchase is correct; the inventory→application hand-off is missing (**BI-01, High**). Stage verdict: purchase **fully functional**, application-from-inventory **not functional**.
