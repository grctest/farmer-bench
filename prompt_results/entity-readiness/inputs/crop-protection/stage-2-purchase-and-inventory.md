# Stage 2 — Purchase and inventory

Goal: purchase debits cash once, adds integer units, enforces lead time; rejection posts nothing.

## Evidence matrix

| Item | Symbol (file:line) | Evidence |
|---|---|---|
| Purchase tool | `order_input` (`registry/inputs.ts:158-488`) | source-verified |
| Order engine | `input-market.ts:595-1023` | source-verified |
| Positive integer quantity | `input-market.ts:616-622` | source-verified |
| Supplier category check | `input-market.ts:623-633` | source-verified |
| Lead time | `input-market.ts:654-659`, `:897-905` | source-verified |
| Cash posted once | `input-market.ts:920-932` | source-verified |
| Delivery to inventory | `input-market.ts:1048-1099` | source-verified |
| Rejection leaves state | `input-market.ts:839-848` | source-verified |

## Trace

Chemical orders charge `prepaid_expenses`/`cash`, then deliver `inventory` with unit `L` on the due morning tick. Price comes from the catalog (with shock/index multipliers), never from the caller.

## Assessment

Purchase and inventory are correct and at-most-once. Stage verdict: **fully functional**.
