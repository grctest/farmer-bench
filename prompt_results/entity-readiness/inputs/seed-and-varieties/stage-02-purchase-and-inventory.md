# Stage 2 — Purchase and inventory

## Scope

Verify the purchase tool debits cash once, adds integer units to input inventory, enforces lead time, and posts nothing on a rejected purchase.

## Verdict

**Functional** with two local defects: `relicense_seed`'s schema cannot pass `seedLotId` (F-S5) and `plug-*` SKUs bypass the seed restocking fee (F-S8).

## Evidence matrix

| Gate | Claim | Source symbol / file | Evidence class | Result |
|---|---|---|---|---|
| Exposed | `order_input` is one registry entry, domain `inputs`, phase `M/A/E`, order 51 | `src/farmbench/tools/registry/inputs.ts#inputsToolEntries` | source-verified | Pass |
| Exposed | Closed provider schema admits product/quantity/variety aliases | `inputs.ts#inputActionSchema`; `schemaWithExtraArgs`; `input-schema-fallbacks.ts#fallbackArgKeysFor` | source-verified | Pass |
| Reachable | No domain prerequisite; available every morning/afternoon/evening | `registry.ts#availableToolsForState` (no `available`/`prerequisite` on entry) | source-verified | Pass |
| Executed | Dispatcher validates/normalizes and calls the handler | `runner/dispatcher.ts#invokeToolCore` → `normalizeToolArgKeys` → `tool.invoke` | source-verified | Pass |
| Executed | Handler resolves product/supplier from `context.catalog`; no caller price | `inputs.ts:164-220` → `input-market.ts#placeInputOrder` | source-verified | Pass |
| Executed | Quantity must be a positive safe integer | `input-market.ts:610-616` (`Number.isSafeInteger(quantity)`) | source-verified | Pass |
| Executed | Lead time applied from supplier `delivery` | `placeInputOrder` `leadDays` (next_morning=1, weekly_slot=7, else 3); dueDay/dueYearIndex rollover | source-verified | Pass |
| Executed | Purchase debits cash once | `postLedgerEntry` (`prepaid_expenses` debit / `cash` credit) in `placeInputOrder` | source-verified | Pass |
| Executed | Delivery moves prepaid → inventory and mints the lot once | `deliverDueInputOrders` (`input-market.ts:1049`), called from `market-system.ts:1008` on the morning tick | source-verified | Pass |
| Effective | Inventory lot carries integer `quantity`, `unit`, `valueCents`, `seedLot`, `specialtyIdentity` | `deliverDueInputOrders` lot literal; `mintOrderedSeedLot` | source-verified | Pass |
| Effective | Rejected purchase posts nothing | all guards precede `postLedgerEntry`; return `{ state, ... }` unchanged | source-verified | Pass |
| Settled | Delivery ledger balances (`inventory` debit / `prepaid_expenses` credit) | `deliverDueInputOrders` | source-verified | Pass |
| Settled | Cancellation refunds prepaid less seed deposit | `cancelInputOrder` (`input-market.ts:395`) | source-verified | Pass for `seed-*`; F-S8 for `plug-*` |
| Observable | `order_input` returns dueDay/etaTick/cost/deposit/varietyAvailability | `inputs.ts` result data; `placeInputOrder` data | source-verified | Pass |
| Observable | `get_input_market` publishes quotes, stock, ETA and in-transit cents | `markets.ts:2531`; `market-input-quote.ts#inputMarketQuote`; `market-input-read.ts#inputMarketExtras` | source-verified | Pass (base SKU only) |
| Repeatable | Duplicate delivery is rejected by lot-id check; duplicate order ids derive from ledger count | `deliverDueInputOrders` throw on existing `inventoryLotId`; `PO-<posting count>` | source-verified | Pass |

## Trace

1. **Tool:** `order_input` (`src/farmbench/tools/registry/inputs.ts:158`), domain `inputs`, phase `M/A/E`. Schema is `schemaWithExtraArgs('order_input','inputs', …)` so provider-visible properties include `product`/`product_id`, `quantity`/`qty`, `variety`/`varietyId`/`variety_id`, delivery-day aliases, seed-lot options and refuge keys.
2. **Handler → engine.** `order_input` reads the product from `context.catalog.products.products`, the supplier from `supplier_policies`, applies the variety premium and `varietyOrderAvailability` discount, then calls `placeInputOrder` (`engine/input-market.ts:595`).
3. **Validation/guards (all before any ledger write):** positive safe-integer quantity; supplier category coverage; seed refuge gate (`refugeOrderGate`, `seedOrderRefugeCheck`); supplier stock cap `INPUT_STOCK_CAPS.seed` (20,000,000) and shielding; seeded supplier strike/price shock (seed suppliers have `strike_exposure: null`, `price_shock_events: null`); shock rationing; integer-cent gross/safe check; cash sufficiency; seed-lot argument validation (`mintOrderedSeedLot`).
4. **Posting.** `placeInputOrder` posts one balanced entry (`debit prepaid_expenses`, `credit cash`) and appends a `ScheduledItemState` of kind `input_delivery` with `dueDay`/`dueYearIndex`, `productId`, `quantity`, `unit`, `inventoryLotId`, `seedLot`, `specialtyIdentity`.
5. **Delivery caller.** `src/farmbench/engine/market-system.ts:1008` calls `deliverDueInputOrders`; it is a no-op unless `clock.phase === 'morning'`. Due orders (<= today) post `debit inventory / credit prepaid_expenses`, append the inventory lot, remove the scheduled item, and emit `INPUT_DELIVERY_LATE` if late.
6. **Persisted state.** `state.inventory` (lot `id: L-<PO>`), `state.scheduled` (`input_delivery`), `state.ledger`, `state.finance.cashCents`, `state.notices`, and `state.extendedSystems.inputMarket` reputation.
7. **Invariants.** `assertScheduledItems` (`invariants-extra.ts:807`) validates scheduled `input_delivery` fields (`amountCents`, `inventoryLotId`, `supplierId`, `unit`, integer `quantity`). `assertStateInvariants` sweeps non-negative safe integers and inventory lot shape.
8. **Cancellation.** `cancel_input_order` refunds `amount − seedOrderCancellationFeeCents` for `isSeedProductId(productId)` and removes the schedule row.

## Findings touching this stage

- F-S5 (Medium) — `relicense_seed` schema lacks `seedLotId`.
- F-S8 (Low) — `plug-*` SKUs are not recognised by `isSeedProductId`, so cancellation refunds them in full even though `order_input` reported a seed deposit.
- F-S11 (Low) — `get_input_market` quotes only base SKUs; variety-adjusted price and the early-order discount are visible only inside `order_input`.

