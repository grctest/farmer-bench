# Stage 2 — Purchase

Claim under test: each purchase posts one expense and creates a uniquely identified
mineral lot; cash and a herd make each product available through the public surface.

**Result: fully functional.** All evidence below is **source-verified**.

## Evidence matrix

| Gate | Status | Public tool / symbol | Handler / mutation | Night caller | Observation | Ledger effect | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|
| E — Exposed | pass | `order_input` | `inputActionSchema` closed schema | — | tool schema | none | `registry/inputs.ts#inputActionSchema`, lines 56-67 | source-verified |
| R — Reachable | pass | `order_input` (phase M/A/E), `manage_livestock` | supply/cash checks in `placeInputOrder` | — | tool list | none on refusal | `input-market.ts#placeInputOrder`, lines 617-635, 828-849 | source-verified |
| X — Executed | pass | `order_input` | `placeInputOrder` → `scheduled` delivery + one ledger posting | `deliverDueInputOrders` (morning tick) | `get_inventory` shows `L-PO-…` lot | 1 expense at order: `prepaid_expenses` debit / `cash` credit; 1 receiving posting at delivery | `input-market.ts#placeInputOrder`, lines 851-852, 907-933; `#deliverDueInputOrders`, lines 1073-1116 | source-verified |
| F — Effective | pass | `manage_livestock action=minerals|feed` | lot consumed once, quantity debited | — | post-call `inventoryKg`, `clearedFlags` | vet bill only when copper poisoning occurs | `registry-livestock-followups.ts#mineralsFollowup`, lines 695-742; `registry-livestock.ts#feedLivestock`, lines 535-586 | source-verified |
| O — Observable | pass | `get_inventory`, `assess_mineral_status` | `mineralStatus`, `mineralBalanceReport` | — | lot id, quantity, cover days | none | `livestock-nutrition.ts#mineralStatus`, `#mineralBalanceReport` | source-verified |
| S — Settled | pass | — | `L-PO-<posting+1>` from ledger posting count; guard throws if lot id already exists | — | — | ledger reconcile | `input-market.ts#placeInputOrder`, lines 851-852, 1073-1077 | source-verified |
| P — Repeatable | n/a | — | — | — | — | — | — | — |

## Complete trace (section 4)

1. **TOOL_REGISTRY** — `order_input` is in `registry/inputs.ts#inputsToolEntries` (order 51,
   phase `M/A/E`). `registry.ts#availableToolsForState` (lines 1054-1087) admits it when
   the domain/phase allow and rejects when cash is short. **source-verified**.
2. **Schema** — `inputActionSchema('order_input')` → `schemaWithExtraArgs` with
   `additionalProperties: false`; the product is named by `product`/`item` and quantity by
   `quantity`/`qty`. No composition field is accepted. **source-verified**.
3. **Handler** — `order_input.invoke` (`registry/inputs.ts`, lines 165-418) resolves the
   product from `context.catalog.products.products`, applies variety/supplier/refuge/COD
   gates, then calls `placeInputOrder`. **source-verified**.
4. **Engine mutation** — `input-market.ts#placeInputOrder` (lines 596-849): validates
   positive safe-integer quantity, supplier category, stock, standing, shocks and funds;
   computes `orderId = PO-<ledger.postings.length+1>` and `inventoryLotId = L-<orderId>`
   (lines 851-852); schedules an `input_delivery` row (lines 907-920); posts **one**
   `prepaid_expenses`/`cash` ledger entry (lines 921-933). **source-verified**.
5. **Night / delivery caller** — `#deliverDueInputOrders` (lines 1063-1116) rejects a
   duplicate lot id (lines 1073-1077), posts the `inventory`/`prepaid_expenses` receiving
   entry and appends the concrete `InventoryLotState` with the unique id. **source-verified**.
6. **Consumption** — `mineralsFollowup` (`registry-livestock-followups.ts`, lines 695-742)
   accepts only lots whose `productId` is `mineral-mix` or `sheep-mineral`, checks
   `quantityKg <= lot.quantity`, and decrements quantity/value exactly once.
   `feedLivestock` (`registry-livestock.ts`, lines 535-586) applies the same once-only
   decrement for the feed path. **source-verified**.
7. **Observation** — `get_inventory` (`registry/observe.ts`, line 421) exposes the lot;
   `assess_mineral_status` reports `inventoryKg`, `dailyNeedKg`, `coverDays`.
   **source-verified**.
8. **Ledger/scoring** — lot `valueCents` is what the purchase expense created and what
   `computeNav` counts as inventory; the lot id is unique by construction and guarded.
   **source-verified**.
9. **Invariants** — duplicate lot id is rejected at delivery; `parseProductCatalog`
   rejects duplicate product ids at load. **source-verified**.

## Notes

- Both SKUs are priced from `feed.json` (`price_index: null`): `mineral-mix` 200c/kg,
  `sheep-mineral` 240c/kg. Distinct ids and prices confirmed **committed-artifact**;
  current loader behaviour **source-verified**.
- The delivery lag (next morning / lead days) is a real availability constraint, not a
  failure: the agent must wait for the lot before feeding. It is disclosed in the
  `order_input` description (`dueDay/dueYearIndex/etaTick`). **source-verified**.
- No purchase defect found. The only expense on a clean purchase is the single order
  posting; a poisonous dose adds a separate, intentional veterinary bill (Stage 4).
