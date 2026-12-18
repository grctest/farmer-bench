# Stage 2 — Purchase and inventory (`fertilizer-p2o5` / `fertilizer-k2o`)

Persona: seed `1`, `realism_v1`, canonical `standard` opening, 365-day horizon.
**Verdict: fully functional.** All claims are **source-verified**.

## Evidence matrix

| Gate | Status | Evidence (current symbol) | Class |
|---|---|---|---|
| Exposed (E) | pass | `tools/registry/inputs.ts#inputsToolEntries`: `order_input` order 51, domain `inputs`, phase `M/A/E`, exact schema `inputActionSchema('order_input')`; `cancel_input_order` order 51.2. Single registration each. | source-verified |
| Reachable (R) | pass | Requires a catalog product and a supplier whose `product_categories` includes `fertilizer` (`engine/input-market.ts#placeInputOrder` 624-634); `coop_standard` is the catalog supplier for both P/K rows. Cash gate at 840-849; supplier lead time `next_morning` → 1 day (655-660). | source-verified |
| Executed (X) | pass | `placeInputOrder` validates positive safe-integer quantity (617-623), computes catalog-derived unit price (662-813), posts one balanced `prepaid_expenses`/`cash` entry (921-933), creates one `input_delivery` scheduled item (907-920), and returns `OK`/`PARTIAL_FILL`. Rejections return the **unchanged** `state` object (617, 624, 663, 695, 715, 741, 814, 833, 840). | source-verified |
| Effective (F) | pass | `engine/market-system.ts#createMarketSystem` calls `#deliverDueInputOrders` every morning tick (987); that helper mints an inventory lot with `productId`, integer `quantity`, `unit: 'lb'`, `valueCents = order.amountCents` (`input-market.ts:1101-1115`) and posts `inventory`/`prepaid_expenses` once (1078-1094). | source-verified |
| Observable (O) | pass | `get_input_market` publishes live stock, ETA, standing and shock terms; `tools/registry/observe.ts#get_inventory` (421) lists on-hand lots; `buildObservation` carries in-transit prepaid orders and storage lots. | source-verified |
| Settled/durable (S) | pass | One order → one `PO-` scheduled id, one `L-PO-` lot id, one posting at order and one at delivery; `postLedgerEntry` validates balance (`engine/ledger.ts:150-191`); `assertStateInvariants` checks ledger cash equals `finance.cashCents` (`state/invariants.ts:1232-1236`) and lot id uniqueness (1375-1376). | source-verified |
| Repeatable (P) | pass | `cancel_input_order` refunds non-seed orders in full and removes the schedule (`input-market.ts#cancelInputOrder` 396-453, 424-452); a second order derives a new `PO-` id from `ledger.postings.length + 1` (851). | source-verified |

## Complete trace

| Link | Current reality |
|---|---|
| Public tool/action + exact schema | `order_input`: `product`/`item` aliases, `quantity`/`qty`, optional `supplier`, `delivery_day`, stock/refuge hints (65 declared keys). `cancel_input_order`: `orderId`/`order_id`/`order`. |
| Registration / availability predicate | `inputsToolEntries` order 51 / 51.2, phase `M/A/E`; `TOOL_REGISTRY` imports `inputsToolEntries` at `registry.ts:61`, spreads at 197. No duplicate `order_input` name in `src/farmbench/tools`. |
| Handler | `tools/registry/inputs.ts:165-486` → catalog product (173) and supplier (181) → `placeInputOrder` (395-418); COD rating remap (376-394); short-fill ETA notice (429-470). |
| Engine mutation | `engine/input-market.ts#placeInputOrder`: price from `product.base_price.amount_cents` × state-derived multipliers (662-813); single posting (921-933); scheduled item (907-920). No caller-supplied `priceCents` is read. |
| Scheduler/Night caller | `engine/market-system.ts#createMarketSystem` → `deliverDueInputOrders(next)` (987) on the `markets` slot; `engine/systems.ts#createStandardSystems` builds it (196). `engine/tick.ts#CANONICAL_SYSTEM_ORDER` fixes `markets` before `finance`/`scoring`/`observation` (26-43). |
| Persisted state and invariants | `state.scheduled[]` `input_delivery` with `amountCents`, `quantity`, `unit`, `inventoryLotId`; then `state.inventory[]` lot. `state/invariants-extra.ts:793` validates input-delivery items; `state/invariants.ts:1054-1059` bounds reserved fertilizer against available inventory. |
| Observation / alert | `get_input_market`, `get_inventory`, `INPUT_ETA_REVISED` notice on short fill (`inputs.ts:465`), `INPUT_DELIVERY_LATE` notice on late delivery (`input-market.ts:1126`). |
| Ledger/NAV settlement | Order: `prepaid_expenses` debit / `cash` credit. Delivery: `inventory` debit / `prepaid_expenses` credit. Cancellation reverses the prepaid amount. NAV: `computeNav` inventory bucket from lot `valueCents`. |
| Exact source symbols | `tools/registry/inputs.ts#inputsToolEntries`; `engine/input-market.ts#placeInputOrder`, `#deliverDueInputOrders`, `#cancelInputOrder`; `engine/market-system.ts#createMarketSystem`; `engine/ledger.ts#postLedgerEntry`. |
| Evidence class | source-verified |

## Failure paths (source-verified, non-destructive)

- Unknown product id → `UNKNOWN_ID` with unchanged state (`inputs.ts:176-178`).
- Non-integer or non-positive quantity → `VALIDATION_ERROR` with unchanged state
  (`input-market.ts:617-623`).
- Supplier not offering `fertilizer` → `VALIDATION_ERROR` (624-634).
- Insufficient cash → `INSUFFICIENT_FUNDS` with `requiredCents`/`availableCents`
  and unchanged state (840-849); COD rating can remap it to `COD_REQUIRED`
  (`inputs.ts:419-428`).
- Stock-out / strike / rationing → `STOCK_OUT` or short `PARTIAL_FILL` with an
  ETA-revision notice (695-751, `inputs.ts:429-470`).

## Findings

None in this stage.