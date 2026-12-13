# Stage 2: Purchase and inventory

Entity `fertilizer-n`. Setup: seed 42 · current ruleset (`realism_v1`) · "standard diversified farm" · 365 days · runtime **not re-probed**.

## Evidence matrix

| Gate | Finding | Class |
|---|---|---|
| Exposed | `order_input` is a single `inputs` entry, phase `M/A/E`, schema `inputActionSchema('order_input')` (`src/farmbench/tools/registry/inputs.ts:158-165`). | source-verified |
| Quantity is an integer | `placeInputOrder` rejects a non-safe-integer or non-positive quantity with `VALIDATION_ERROR` before any posting (`src/farmbench/engine/input-market.ts:616-622`). A product priced per `lb` is therefore bought in whole pounds. | source-verified |
| Cash debited once | A successful order posts exactly one ledger entry: `prepaid_expenses` debit / `cash` credit for `costCents` (`src/farmbench/engine/input-market.ts:920-932`). | source-verified |
| Rejected purchase posts nothing | Every rejection (`VALIDATION_ERROR`, `STOCK_OUT`, `INSUFFICIENT_FUNDS`, strike/rationing guards) returns `{ state, code, data }` with the unchanged state before the ledger call (`src/farmbench/engine/input-market.ts:616-848`). | source-verified |
| Inventory added | `deliverDueInputOrders` runs in the Morning phase for due `input_delivery` items, posts `inventory` debit / `prepaid_expenses` credit and appends the lot `{ id, productId, quantity, unit, valueCents }` (`src/farmbench/engine/input-market.ts:1048-1133`). | source-verified |
| Lead time | `coop_standard` has `delivery: next_morning`, so `leadDays = 1` (`src/farmbench/catalog/data/products/manifest.json:48-60`; `src/farmbench/engine/input-market.ts:654-659`). A late delivery is caught up with an `INPUT_DELIVERY_LATE` notice, never stranded (`input-market.ts:1093-1130`). | source-verified |
| Price authority | Unit price = catalog `base_price` × supply-shock × macro-index × supplier standing, floored at 1 cent; bulk discount applied to the fulfilled quantity (`src/farmbench/engine/input-market.ts:751-831`). Caller price keys never enter. | source-verified |
| Cancellation | `cancelInputOrder` refunds the prepaid amount (full for fertilizer) and removes the scheduled item (`src/farmbench/engine/input-market.ts:395-405`; `src/farmbench/tools/registry/inputs.ts` `cancel_input_order`). | source-verified |
| Invariant | A scheduled delivery must be complete and must not duplicate an existing lot id (`src/farmbench/engine/input-market.ts:1062-1075`); scheduled input rows are structurally checked by `src/farmbench/engine/state/invariants-extra.ts:776`. | source-verified |

## Trace

- Public tool/action: `order_input` (`src/farmbench/tools/registry/inputs.ts:158`), aliases `product_id|productId`, `quantity`, `supplier_id`, optional `deliveryDay`.
- Handler: the inputs entry calls `placeInputOrder` with the catalog product and supplier policy (`src/farmbench/tools/registry/inputs.ts` order_input invoke).
- Engine mutation: `postLedgerEntry` (cash → prepaid) plus one `input_delivery` scheduled item (`src/farmbench/engine/input-market.ts:906-932`).
- Scheduler/Night caller: `deliverDueInputOrders` on the Morning tick (`src/farmbench/engine/input-market.ts:1048-1052`).
- Persisted state/invariants: `state.scheduled`, `state.inventory`, `state.ledger`; delivered lot is checked against duplicates and the planned quantity.
- Observation: `pendingInputs` in `buildObservation` lists paid-but-undelivered orders with due day (`lat.md/tools.md`).
- Ledger/NAV: prepaid is a NAV asset while in transit (`inputOrdersInTransitCents`, `src/farmbench/engine/input-market.ts:1140-1144`), then inventory book value.

## Findings

None at this stage. Purchase, delivery and cancellation each post once, and a rejected order leaves state untouched.

## Stage verdict

**Pass.**
