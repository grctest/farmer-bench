# Stage 2 — Purchase and inventory — `fertilizer-n`

The purchase tool derives price from the catalog and state, debits cash once, enforces a positive integer quantity and supplier lead time, and posts nothing on rejection. Inventory arrives on the delivery tick, not at order time.

## Evidence matrix

| Claim | Evidence class | Status | Source |
|---|---|---|---|
| `order_input` resolves product from `context.catalog.products`, never from caller price | source-verified | PASS | src/farmbench/tools/registry/inputs.ts:146-159 |
| Quantity must be positive safe integer | source-verified | PASS | src/farmbench/engine/input-market.ts#placeInputOrder:509-515 |
| Price is catalog base × macro/shock/bulk, supplier-derived | source-verified | PASS | src/farmbench/engine/input-market.ts:637-712 |
| Cash debited once via ledger (`prepaid_expenses`/`cash`) | source-verified | PASS | src/farmbench/engine/input-market.ts:800-812 |
| Lead time enforced (`next_morning` = 1 day) | source-verified | PASS | src/farmbench/engine/input-market.ts:547-552, 777-785 |
| Rejected purchase posts nothing (state unchanged) | source-verified | PASS | src/farmbench/engine/input-market.ts:509-515, 719-728 |
| Inventory lot created on delivery tick | source-verified | PASS | src/farmbench/engine/input-market.ts#deliverDueInputOrders:912-937 |

## Full trace

- **Public tool/action + exact schema.** `order_input` (phase `M/A/E`, action `order_input`) accepts `product`/`item`, `quantity`/`qty`, optional `supplier` and `deliveryDay`; supplier policy and product come from catalog context.
- **Registration/availability.** Single registration at `inputs.ts:140`; `TOOL_REGISTRY`/`providerVisibleTools` as stage 1; phase gate M/A/E.
- **Handler.** `inputs.ts:146-467` → `placeInputOrder` (`input-market.ts:488`).
- **Engine mutation.** Schedules `input_delivery` with `quantity: fulfillable`, `unit: product.base_price.unit = 'lb'`; posts ledger once; `cancel_input_order` (`inputs.ts:473`) refunds in full for non-seed categories.
- **Scheduler/Night caller.** `deliverDueInputOrders` runs on the morning phase (`input-market.ts:912-915`) and mints the `L-PO…` inventory lot once; duplicate lot throws fail-closed (:935-937).
- **Persisted state/invariants.** `state.scheduled`, `state.inventory`, `ledger.postings`, `finance.cashCents`; `assertStateInvariants` checks integer quantities and ledger/cash.
- **Observation/alert.** `get_input_market` (`market-input-read.ts`), `get_inventory` (`observe.ts:369`), pending-inputs in `buildObservation` (`observe.ts:1704`).
- **Ledger/NAV.** `prepaid_expenses` bucket valued at par in `scoring.ts#scoreFarmRun:930` (breakdown at :574).
- **Exact source symbols.** `placeInputOrder:488`, `supplierOrderFill`, `bulkDiscountCents:228`, `deliverDueInputOrders:912`, `cancelInputOrder:321`.
- **Evidence class.** Source-verified; runtime not re-probed.

## Gate notes

Exposed PASS. Reachable PASS (supplier category must include fertilizer — `supplier_policies`). Executed PASS. Effective PASS. Observable PASS. Settled/durable PASS. Repeatable PASS.

## Stage verdict

**Partially functional** — purchase mechanics source-complete; no runtime order was placed.
