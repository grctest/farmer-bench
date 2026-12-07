# Stage 2: Purchase and inventory

Entity `fertilizer-n`. Setup: seed 42 · current ruleset · "standard diversified farm" · 365 days · runtime **not re-probed**.

## Evidence matrix

| Gate | Finding | Class |
|---|---|---|
| Exposed | `order_input` (domain `inputs`, phase `M/A/E`) reads `product|item` and `quantity|qty` ([[../../../src/farmbench/tools/registry/inputs.ts]]:155-190). | source-verified |
| Reachable | Product and supplier must exist in the catalog context (inputs.ts:173-186); supplier must list the category ([[../../../src/farmbench/engine/input-market.ts]]:623-633). | source-verified |
| Executed | `placeInputOrder` validates a positive safe-integer quantity (input-market.ts:616-622) and prices from `product.base_price` (input-market.ts:661, 756-812). | source-verified |
| Cash once | One posting: `prepaid_expenses` debit / `cash` credit (input-market.ts:920-932); delivery posts `inventory` debit / `prepaid_expenses` credit (input-market.ts:1076-1092). | source-verified |
| Inventory | Delivery creates one lot with the product's own unit and the order value (input-market.ts:1097-1112); it refuses a duplicate lot id (input-market.ts:1071-1075). | source-verified |
| Lead time | `next_morning` = 1 day, `weekly_slot` = 7, else 3 (input-market.ts:654-659); delivery is caught up if a Morning tick is skipped (input-market.ts:1053-1059). | source-verified |
| Rejected purchase posts nothing | Insufficient cash returns before the ledger write (input-market.ts:839-848); stock/shock refusals return earlier (input-market.ts:694-750). | source-verified |
| Reservation | Open fertilizer orders reserve `acres × rateLbPerAcre` against inventory ([[../../../src/farmbench/tools/registry-work-orders.ts]]:1603-1629). | source-verified |

## Trace

- Public tool: `order_input` (inputs.ts:155).
- Handler: inline `invoke` → `placeInputOrder` (input-market.ts:595).
- Engine mutation: scheduled `input_delivery` item (input-market.ts:906-919); inventory lot added at delivery (input-market.ts:1097-1112).
- Ledger/NAV: prepaid asset then inventory asset; both appear in `NavBreakdown` ([[../../../src/farmbench/engine/scoring.ts]]:70-116).
- Observation: order result reports `dueDay`, `dueYearIndex`, `etaTick`, `costCents` (input-market.ts:989-1000).

## Bounded note

`quantity` must be a positive safe integer (input-market.ts:616). For `lb`-priced fertilizer this is natural granularity; no defect.

## Stage verdict

**Pass.** Cash is debited once, integer units reach inventory, lead time is enforced, and a rejected purchase posts nothing.
