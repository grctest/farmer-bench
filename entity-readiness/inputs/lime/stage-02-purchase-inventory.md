# Stage 2 — Purchase and inventory — `lime`

Lime purchase uses the shared catalog-derived `order_input` path, with integer `t` units, a single cash debit and next-morning delivery. Rejection posts nothing.

## Evidence matrix

| Claim | Evidence class | Status | Source |
|---|---|---|---|
| Product from catalog context; no caller price | source-verified | PASS | src/farmbench/tools/registry/inputs.ts:146-159 |
| Positive safe-integer quantity and `t` unit | source-verified | PASS | src/farmbench/engine/input-market.ts:509-515; soil_amendment.json:9-12 |
| Catalog base price, no index (pass-through) | source-verified | PASS | src/farmbench/engine/input-market.ts:642-660 |
| Single ledger debit | source-verified | PASS | src/farmbench/engine/input-market.ts:800-812 |
| Lead time enforced | source-verified | PASS | src/farmbench/engine/input-market.ts:547-552, 777-785 |
| Rejection posts nothing | source-verified | PASS | src/farmbench/engine/input-market.ts:719-728 |
| Delivery mints inventory lot | source-verified | PASS | src/farmbench/engine/input-market.ts#deliverDueInputOrders:912-937 |

## Full trace

- **Public tool/action + exact schema.** `order_input` (`product: lime`, `quantity` integer); supplier `coop_standard` includes `soil_amendment`.
- **Registration/availability.** Single `inputs.ts:140`; phase M/A/E.
- **Handler.** `placeInputOrder:488`; `cancel_input_order` refunds non-seed in full.
- **Engine mutation.** Schedules `input_delivery` with `unit: t`; posts ledger once; duplicate lot throws fail-closed.
- **Scheduler/Night caller.** `deliverDueInputOrders:912`.
- **Persisted state/invariants.** `scheduled`, `inventory`, `ledger`, `cash`.
- **Observation/alert.** `get_input_market`, `get_inventory`.
- **Ledger/NAV.** `prepaid_expenses` at par in scoring.
- **Exact source symbols.** `placeInputOrder:488`, `deliverDueInputOrders:912`.
- **Evidence class.** Source-verified; runtime not re-probed.

## Gate notes

Exposed PASS. Reachable PASS. Executed PASS. Effective PASS. Observable PASS. Settled/durable PASS. Repeatable PASS.

## Stage verdict

**Partially functional** — purchase mechanics source-complete; no runtime order placed.
