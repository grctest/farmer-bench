# Stage 2: Purchase and inventory

Entity `lime`. Setup: seed 42 · current ruleset (`realism_v1`) · "standard diversified farm" · 365 days · runtime **not re-probed**.

## Evidence matrix

| Gate | Finding | Class |
|---|---|---|
| Exposed | `order_input` is one `inputs` entry, phase `M/A/E` (`src/farmbench/tools/registry/inputs.ts:158-165`). | source-verified |
| Integer units | `placeInputOrder` requires a positive safe-integer quantity (`src/farmbench/engine/input-market.ts:616-622`); lime is priced per ton, so purchases are whole tons only. | source-verified |
| Cash debited once | One ledger entry per accepted order: `prepaid_expenses` debit / `cash` credit (`src/farmbench/engine/input-market.ts:920-932`). | source-verified |
| Rejected purchase posts nothing | Guards return the unchanged state before the ledger call (`src/farmbench/engine/input-market.ts:616-848`). | source-verified |
| Inventory added | `deliverDueInputOrders` creates the ton lot and posts prepaid→inventory (`src/farmbench/engine/input-market.ts:1048-1133`). | source-verified |
| Lead time | `coop_standard` is `next_morning` → one-day lead (`src/farmbench/catalog/data/products/manifest.json:48-60`; `src/farmbench/engine/input-market.ts:654-659`). | source-verified |
| Cancellation | Non-seed orders refund the prepaid total (`src/farmbench/engine/input-market.ts:395-405`). | source-verified |

## Trace

- Public tool: `order_input` / `cancel_input_order` (`src/farmbench/tools/registry/inputs.ts`).
- Handler: `placeInputOrder` (`src/farmbench/engine/input-market.ts:595`).
- Engine mutation: ledger posting + `input_delivery` scheduled item (`:906-932`).
- Scheduler/Night caller: `deliverDueInputOrders` on the Morning tick (`:1048-1052`).
- Persisted state/invariants: `scheduled`, `inventory`, `ledger`; delivery checks lot-id uniqueness and completeness (`:1062-1075`).
- Observation: `pendingInputs` with due day (`lat.md/tools.md#Observations`).
- Ledger/NAV: prepaid in transit (`:1140-1144`) → inventory book value.

## Findings

None at this stage. A rejected purchase posts nothing and a successful one posts once.

## Stage verdict

**Pass.**
