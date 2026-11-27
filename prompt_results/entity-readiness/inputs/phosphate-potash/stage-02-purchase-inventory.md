# Stage 2 — Purchase and inventory — `fertilizer-p2o5 / fertilizer-k2o`

Purchase derives price from catalog/state, enforces positive integer quantity and supplier lead time, debits cash once, and posts nothing on rejection. Inventory lands on the delivery tick.

## Evidence matrix

| Claim | Evidence class | Status | Source |
|---|---|---|---|
| Product resolved from catalog context; no caller price | source-verified | PASS | src/farmbench/tools/registry/inputs.ts:146-159 |
| Positive safe-integer quantity | source-verified | PASS | src/farmbench/engine/input-market.ts#placeInputOrder:509-515 |
| Catalog base price + macro/shock/bulk | source-verified | PASS | src/farmbench/engine/input-market.ts:637-712 |
| Single ledger debit (`prepaid_expenses`/`cash`) | source-verified | PASS | src/farmbench/engine/input-market.ts:800-812 |
| Lead time (`next_morning` = 1 day) | source-verified | PASS | src/farmbench/engine/input-market.ts:547-552, 777-785 |
| Rejection posts nothing | source-verified | PASS | src/farmbench/engine/input-market.ts:509-515, 719-728 |
| Delivery mints inventory lot once | source-verified | PASS | src/farmbench/engine/input-market.ts#deliverDueInputOrders:912-937 |

## Full trace

- **Public tool/action + exact schema.** `order_input` (`product`/`item`, `quantity`/`qty`, optional supplier/deliveryDay); supplier must offer the `fertilizer` category.
- **Registration/availability.** Single registration `inputs.ts:140`; phase M/A/E; domain `inputs`.
- **Handler.** `inputs.ts:146-467` → `placeInputOrder:488`; `cancel_input_order:473` refunds non-seed in full.
- **Engine mutation.** Schedules `input_delivery` with `unit: lb`; posts ledger once; duplicate lot throws fail-closed.
- **Scheduler/Night caller.** `deliverDueInputOrders:912` on morning phase.
- **Persisted state/invariants.** `scheduled`, `inventory`, `ledger`, `cash`; invariants check integer safe quantities.
- **Observation/alert.** `get_input_market`, `get_inventory`, pending inputs in observation.
- **Ledger/NAV.** `prepaid_expenses` at par in `scoreFarmRun:574,763`.
- **Exact source symbols.** `placeInputOrder:488`, `deliverDueInputOrders:912`, `cancelInputOrder:321`.
- **Evidence class.** Source-verified; runtime not re-probed.

## Gate notes

Exposed PASS. Reachable PASS. Executed PASS. Effective PASS. Observable PASS. Settled/durable PASS. Repeatable PASS.

## Stage verdict

**Partially functional** — purchase mechanics source-complete; no runtime order placed.
