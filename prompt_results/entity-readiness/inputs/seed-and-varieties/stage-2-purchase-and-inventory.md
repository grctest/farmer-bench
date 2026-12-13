# Stage 2: Purchase and inventory

Entities `seed-*` / variety ids. Setup: seed 42 · current ruleset (`realism_v1`) · "standard diversified farm" · 365 days · runtime **not re-probed**.

## Evidence matrix

| Gate | Finding | Class |
|---|---|---|
| Exposed | `order_input` is one `inputs` entry, phase `M/A/E` (`src/farmbench/tools/registry/inputs.ts:158-165`). | source-verified |
| Integer units | `placeInputOrder` requires a positive safe-integer quantity (`src/farmbench/engine/input-market.ts:616-622`). | source-verified |
| Cash debited once | One ledger entry: `prepaid_expenses` debit / `cash` credit (`src/farmbench/engine/input-market.ts:920-932`). | source-verified |
| Rejected purchase posts nothing | Guards return the unchanged state before the ledger call (`:616-848`). | source-verified |
| Inventory added | `deliverDueInputOrders` creates the lot (with seed-lot metadata) and posts prepaid→inventory (`:1048-1133`; seed lot minting `:856-877`). | source-verified |
| Lead time | `coop_standard` is `next_morning` → one-day lead (`src/farmbench/catalog/data/products/manifest.json:48-60`; `src/farmbench/engine/input-market.ts:654-659`). | source-verified |
| Variety encoding | A purchased variety rewrites the product id to `seed-<crop>::<variety>` and applies the premium/discount to the catalog price (`src/farmbench/tools/registry/inputs.ts:232-263`; `src/farmbench/catalog/varieties.ts:66-83`). | source-verified |
| Cancellation | Seed orders refund the prepaid total less a restocking fee (`src/farmbench/engine/input-market.ts:395-405`). | source-verified |

## Trace

- Public tools: `order_input`, `cancel_input_order`.
- Handler: `placeInputOrder` (`src/farmbench/engine/input-market.ts:595`).
- Engine mutation: ledger posting + `input_delivery` scheduled item (`:906-932`).
- Scheduler/Night caller: `deliverDueInputOrders` on the Morning tick (`:1048-1052`).
- Persisted state/invariants: `scheduled`, `inventory`, `ledger`; delivery checks lot-id uniqueness and completeness (`:1062-1075`).
- Observation: `pendingInputs` with due day (`lat.md/tools.md#Observations`).

## Findings

None at this stage.

## Stage verdict

**Pass.**
