# Stage 2 — Purchase and inventory

Goal: seed purchase debits cash once, adds integer units, enforces lead time; rejection posts nothing.

## Evidence matrix

| Item | Symbol (file:line) | Evidence |
|---|---|---|
| Purchase tool | `order_input` (`registry/inputs.ts:158-488`) | source-verified |
| Positive integer quantity | `input-market.ts:616-622` | source-verified |
| Variety premium derived | `registry/inputs.ts:243-262` | source-verified |
| Variety/crop match gate | `registry/inputs.ts:215-231` | source-verified |
| Refuge gate | `registry/inputs.ts:327-344`; `input-market.ts:634-653` | source-verified |
| COD gate | `registry/inputs.ts:376-428` | source-verified |
| Seeded strike/stock-out | `input-market.ts:672-726` | source-verified |
| Cash posted once (prepaid) | `input-market.ts:920-932` | source-verified |
| Seed lot minted | `input-market.ts:856-877` | source-verified |
| Delivery into inventory | `input-market.ts:1048-1099` | source-verified |
| Rejected order leaves state | `input-market.ts:616-668`, `:839-848` | source-verified |

## Trace

`order_input` resolves the product/supplier, applies variety pricing from catalog/engine state, runs refuge and COD gates, charges `prepaid_expenses`/`cash`, and schedules delivery. The seed lot carries germination, vigour, purity, storage, harvest year and trait licence. Delivery posts `inventory`/`prepaid_expenses` at the due morning tick.

## Assessment

Purchase is state-derived, at-most-once, and refusal-safe. Stage verdict: **fully functional**.
