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
| Apply consumes inventory? | Yes for a full-coverage lot (`consumeAmendmentInventory`, `soil-amendments.ts:113-155`, used at `:279-289`); the handler passes no `requireInventory`/`inventoryLotId` (`registry/soil-amendments.ts:34-39`), so a partial lot is ignored | source-verified (enhancement pass) |

## Trace

Orders charge `prepaid_expenses`/`cash` and arrive on the due morning tick into `inventory` with unit `acre`. `apply_soil_amendment` consumes such a lot when it covers `field.acres` (`soil-amendments.ts:279-292`); a partial lot is left untouched and the full cash price is charged (`:154`, `:293-300`).

## Assessment

Purchase is correct. Full-coverage inventory is consumed; the remaining defects are the ignored partial lot and the implicit inventory-vs-cash choice (**NEW-01, Medium**). The original **BI-01 ("never consumed", High)** is invalidated as stated. Stage verdict: purchase **fully functional**, application-from-inventory **partially functional**.
