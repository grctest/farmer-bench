# Stage 2 — Purchase and inventory — `crop protection SKUs`

Crop-protection purchase uses the catalog-derived `order_input` path with per-litre units, integer quantity, one cash debit and supplier lead time. Rejection posts nothing.

## Evidence matrix

| Claim | Evidence class | Status | Source |
|---|---|---|---|
| Product from catalog context; no caller price | source-verified | PASS | src/farmbench/tools/registry/inputs.ts:146-159 |
| Positive safe-integer quantity and `L` unit | source-verified | PASS | src/farmbench/engine/input-market.ts:509-515; crop_protection.json:9-10 |
| Catalog base price + chemical index/macro/shock/bulk | source-verified | PASS | src/farmbench/engine/input-market.ts:637-712 |
| Single ledger debit | source-verified | PASS | src/farmbench/engine/input-market.ts:800-812 |
| Lead time enforced | source-verified | PASS | src/farmbench/engine/input-market.ts:547-552, 777-785 |
| Rejection posts nothing | source-verified | PASS | src/farmbench/engine/input-market.ts:719-728 |
| Delivery mints inventory lot | source-verified | PASS | src/farmbench/engine/input-market.ts#deliverDueInputOrders:912-937 |

## Full trace

- **Public tool/action + exact schema.** `order_input` (`product` SKU, `quantity` integer); supplier `chemical_dealer` offers `crop_protection` (`manifest.json:81`).
- **Registration/availability.** Single `inputs.ts:140`; phase M/A/E.
- **Handler.** `placeInputOrder:488`; `cancel_input_order` refunds non-seed in full.
- **Engine mutation.** Schedules `input_delivery` with `unit: L`; one posting; duplicate lot throws fail-closed.
- **Scheduler/Night caller.** `deliverDueInputOrders:912`.
- **Persisted state/invariants.** `scheduled`, `inventory`, `ledger`, `cash`.
- **Observation/alert.** `get_input_market`, `get_inventory`.
- **Ledger/NAV.** `prepaid_expenses` at par in scoring.
- **Exact source symbols.** `placeInputOrder:488`, `deliverDueInputOrders:912`, `cancelInputOrder:321`.
- **Evidence class.** Source-verified; runtime not re-probed.

## Gate notes

Exposed PASS. Reachable PASS. Executed PASS. Effective PASS. Observable PASS. Settled/durable PASS. Repeatable PASS.

## Stage verdict

**Partially functional** — purchase mechanics source-complete; no runtime order placed.
