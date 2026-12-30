# Stage 2 — Purchase and inventory

**Verdict: Fully functional** (order → prepaid debit → morning delivery →
inventory lot; integer quantity; rejected orders post nothing).

## Scope

Verify the purchase tool debits cash once, adds integer units to input
inventory, enforces the lead time, and that a rejected purchase posts nothing.

## Evidence matrix

| Gate | Tool / symbol | Observation | Evidence class |
|---|---|---|---|
| Purchase tool | `order_input` (`tools/registry/inputs.ts` order 51, L158) | reads `product`/`item` and `quantity`/`qty`; resolves catalog product + supplier; calls `placeInputOrder` | source-verified |
| Integer quantity | `input-market.ts#placeInputOrder` (L595, L616-L622) | `!Number.isSafeInteger(quantity) || quantity <= 0` → `VALIDATION_ERROR`, state unchanged | source-verified |
| Cash at order | `placeInputOrder` L922-L937 | ledger: debit `prepaid_expenses`, credit `cash`; `cashCents = accountBalanceCents(ledger,'cash')` | source-verified |
| Lead time | `placeInputOrder` L654-L659, L884-L901 | `coop_standard.delivery = next_morning` → 1 day; absent explicit `deliveryDay`, due = clock.day+1 (rolls year at 365) | source-verified |
| Delivery to inventory | `input-market.ts#deliverDueInputOrders` (L1049) ← `market-system.ts` L1008 | only in `morning` phase; debits `inventory`, credits `prepaid_expenses`; appends lot `{id: inventoryLotId, productId, quantity, unit:'acre', valueCents}`; removes schedule item | source-verified |
| Duplicate delivery guard | `deliverDueInputOrders` L1072-L1078 | throws if a lot with the same id exists; schedule removes the item, so at-most-once | source-verified |
| Rejection posts nothing | `placeInputOrder` guards: unknown product/supplier, stock-out, shock, rationing, validation | each returns `{state}` before any ledger write; only `OK`/`PARTIAL_FILL` reach the ledger | source-verified |
| Supplier order fill | `input-market.ts#supplierOrderFill`, `INPUT_STOCK_CAPS.soil_amendment = 500` | bulk orders above 500 partial-fill; routine 40-acre order is unaffected | source-verified |
| Bulk discount | `catalog/data/products/manifest.json` `coop_standard.bulk_discounts` | 4% at ≥10 units, 7% at ≥25, 10% at ≥50; applied by `placeInputOrder` | source-verified |
| Inventory visibility | `get_inventory` (`tools/registry/observe.ts` order 2) | returns inventory lots with product id, quantity and unit | source-verified |
| Rejected purchase post-check | dispatcher post-handler invariants | `assertStateInvariants(nextState)` runs for mutation tools | source-verified |

## Full trace

1. **Exposed.** `order_input`, domain `inputs`, phase `M/A/E`, provider-visible;
   `get_input_market` (phase `*`) publishes `biochar` price, unit `acre`,
   supplier `coop_standard`, delivery ETA and bulk tiers.
2. **Execute.** `order_input` → `placeInputOrder(state, product, supplier,
   quantity, {seed})`. Validations run before any mutation: quantity integer,
   supplier category includes `soil_amendment`, stock cap, seeded strike,
   active shocks/rationing, price derivation, then ledger.
3. **Mutation.** `postLedgerEntry` debits `prepaid_expenses` and credits `cash`
   once; appends a `ScheduledItemState {kind:'input_delivery', dueDay,
   dueYearIndex, quantity, unit, inventoryLotId, amountCents}`.
4. **Scheduler / tick caller.** `createMarketSystem(...).run` calls
   `deliverDueInputOrders(next)` every tick; that function gates on
   `state.clock.phase === 'morning'`. `runTick` calls all systems then
   `assertStateInvariants`.
5. **Delivery.** On the due morning, the ledger debits `inventory` and credits
   `prepaid_expenses`; the inventory lot appears with `unit === 'acre'` and
   `valueCents === amountCents`; the schedule item is removed.
6. **Observation.** `get_inventory` lists the lot; `get_observation` does not
   include a per-product supply summary (agent uses `get_inventory`).
7. **NAV.** Cash → prepaid → inventory at cost; NAV is unchanged across the
   three steps (no write-down/haircut for the amendment lot), so a bought but
   unapplied biochar lot carries at book cost.
8. **Invariants.** `assertStateInvariants` validates the scheduled item and the
   inventory lot on each tick.

## Gate result

- **Reachable**: yes — cash sufficiency, supplier membership, catalog price.
- **Executed**: yes — synchronous order, morning delivery, at-most-once posting.
- **Rejected purchase posts nothing**: yes — pure-return guards throughout.
- **Units / integers**: quantity is a positive safe integer; inventory unit is
  the catalog unit `acre`.
- **Lead time**: next-morning (1 day) enforced by schedule and the morning gate.
