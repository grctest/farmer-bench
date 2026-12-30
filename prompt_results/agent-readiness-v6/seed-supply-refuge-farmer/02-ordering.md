# 02 — Ordering

Stage verdict: **Partially functional** (source-verified).

`order_input` and `cancel_input_order` are exposed, schema-admitted, dispatched, and post prepaid/inventory/refund ledger entries correctly. Partial fill, deposit and refund arithmetic agree. The remaining defects are a neutral-standing 90% fill cap (SSR-04), a supplier-day keyed strike/shock draw (SSR-08), and a whole-number seed-units requirement for fractional lb/bu crops (SSR-09).

## Complete trace

| Field | Value | Evidence class |
|---|---|---|
| Public tools | `order_input` (order 51, phase `M/A/E`) and `cancel_input_order` (order 51.2, phase `M/A/E`) in `inputsToolEntries` (`src/farmbench/tools/registry/inputs.ts:154,158,492`) | source-verified |
| Registry / admission | included in `TOOL_REGISTRY` via `inputsToolEntries` (`registry.ts:198`); `isAgentAdmitted` true; `providerVisibleTools` exports it | source-verified |
| Availability | `availableToolsForState` phase filter only; `inputs` is not in `DRY_RUN_DOMAINS`, so `dry_run` is rejected | source-verified |
| Exact schema | `inputActionSchema(name)` = `schemaWithExtraArgs(name,'inputs', READ_ONLY_IGNORED_ARG_KEYS)` → `{type:'object', additionalProperties:false, properties: fallbackArgKeysFor(name) ∪ READ_ONLY_IGNORED_ARG_KEYS}` (`registry/schema-extras.ts:16`, `input-schema-fallbacks.ts:fallbackArgKeysFor`) | source-verified |
| Admitted aliases | `product|item`, `quantity|qty`, `supplier|supplier_id`, `variety|varietyId|variety_id`, `deliveryDay|delivery_day|deliverDay`, `refugeAcres|refuge_acres|refuge`, `refugeTotalAcres|refuge_total_acres|totalAcres|total_acres`, `savedSeed|saved_seed|farmSaved`, `germTested|germ_tested`, `germinationPct|germination_pct`, `vigor`, `purity`, `storageCondition|storage_condition`, `harvestYear|harvest_year`, `traitLicensed|trait_licensed`, `supplierStockUnits|supplierStock` (declared but ignored), `orderId|order_id|order` | source-verified |
| Handler (`order_input`) | closure at `inputs.ts:167-487` resolves product/supplier/variety, builds `seedLotArgs`, pre-checks `refugeOrderGate`, calls `placeInputOrder` (`input-market.ts:595`); maps `INSUFFICIENT_FUNDS`→`COD_REQUIRED` when supplier requires COD; emits `INPUT_ETA_REVISED` on short fill | source-verified |
| Handler (`cancel_input_order`) | closure at `inputs.ts:499-514` → `cancelInputOrder` (`input-market.ts:395`) | source-verified |
| Engine mutation | `placeInputOrder` computes `fulfillable` from `inputAvailability`→strike→shock rationing (`input-market.ts:662-760`), prices from `macroAdjustedUnitPriceCents` + shock multiplier + standing + bulk tier (`:760-820`), checks cash, posts `prepaid_expenses` debit / `cash` credit, appends `scheduled` row (`kind:'input_delivery'`, future `dueYearIndex`), records supplier standing (once keyed) | source-verified |
| Delivery | `deliverDueInputOrders` (`input-market.ts:1049`) runs on the morning tick from `createMarketSystem` (`market-system.ts:1008`): posts `inventory` debit / `prepaid_expenses` credit, moves `seedLot` and `specialtyIdentity` onto the inventory lot, removes the schedule row, adds a late notice when applicable | source-verified |
| Scheduler / Night caller | `deliverDueInputOrders` is the only Night/morning caller; `advanceSupplyShocks` may re-ration pending orders via `revalidateSupplyShockExposure` (`supply-shocks.ts:392`) | source-verified |
| Persisted state + invariants | `state.scheduled`, `state.ledger`, `state.finance.cashCents`, `state.inventory`, supplier reputation key; `assertScheduledItems` validates `dueYearIndex/dueDay/amountCents/quantity/inventoryLotId/supplierId` (`invariants-extra.ts:865-905`); ledger/cash equality `invariants.ts:286` | source-verified |
| Observation / alert | `order_input` result carries `dueDay/dueYearIndex/etaTick/costCents/fulfilledQuantity/requestedQuantity/depositCents/priceMultiplier/priceShockApplied/rationingPct/substituteUsed/ignoredArgs`; short-fill adds `INPUT_ETA_REVISED`; `get_input_market` reports `scheduledInputOrders`, `inputOrdersInTransitCents` | source-verified |
| Ledger / NAV | prepaid is counted at par (`scoring.ts:911-913`); delivery converts prepaid → inventory basis; cancellation debits cash (refund) + marketing (fee), credits prepaid (`input-market.ts:424-450`) | source-verified |

### Order-cost arithmetic (source-derived)

```
fulfillable = floor( rationedSupplyQuantity(
   min(quantity, round(min(stock, quantity) * (0.8 + 0.2 * supplierScore/100))) ) )
unitPrice   = round( macroAdjusted(base * shockMultiplier, priceIndex, cornMove)
                     * supplierStandingPriceMultiplier )
cost        = fulfillable * unitPrice - bulkDiscount(fulfillable)
```

At the default supplier score of `50` (`DEFAULT_REPUTATION_SCORE`, `reputation.ts:65`) the availability factor is `0.8 + 0.2*0.5 = 0.9`, so **a neutral farm receives 90% of every requested quantity** (SSR-04). For seed goods (`base_price` = 1 cent per seed), `bulkDiscounts.minimum_units` of 50 is always crossed, so the 10% tier applies to every meaningful seed order. Evidence class: source-verified.

## Evidence matrix

| Gate | Result | Evidence class |
|---|---|---|
| Exposed | Pass — one registration each, aliases in schema, no placeholder | source-verified |
| Reachable | Pass — phase `M/A/E`, cash and product/supplier checks return actionable codes | source-verified |
| Executed | Pass — `validateToolArgs` → real handler; `placeInputOrder` mutates; delivery reaches inventory | source-verified |
| Effective | Pass — price derived from catalog, supplier standing and shocks; caller cannot forge price/stock (`supplierStockUnits` echoed as ignored) | source-verified |
| Observable/recoverable | Pass — exact eta, cost, fill; `STOCK_OUT/PARTIAL_FILL/COD_REQUIRED` codes; cancellation refunds | source-verified |
| Settled/durable | Pass — balanced ledger postings; schedule row survives tick; invariants enforce it | source-verified |
| Repeatable/economical | Pass with defects — year-boundary forward delivery rolls `dueYearIndex`; neutral 90% fill and supplier-day draw limit repeatability | source-verified |

## Findings in this stage

- **SSR-04 (Medium):** neutral supplier standing (50) forces a 90% partial fill on every order, so a fixed quantity cannot be delivered exactly in one call; repeated top-ups converge geometrically.
- **SSR-08 (Medium):** the strike and price-shock draws are addressed by `yearIndex/day/supplierId` only (`input-market.ts:706,777` and `market-input-quote.ts:83,107`), not by order identity, so a struck/shocked supplier day poisons every retry that day and the quote correctly predicts the same outcome.
- **SSR-09 (Medium):** `seedUnits` must be a safe integer (`registry-work-order-planting.ts:1009-1023`). For lb/ac and bu/ac crops whose `quantity * field.acres` is fractional (e.g. canola `5.5 lb/ac` on a non-integer field) planting is refused unless the caller supplies a rounded `seedUnits`; ordering is also restricted to whole units (`placeInputOrder` `quantity` safe-integer check).
- **SSR-11 (Low):** ordering early vs late in the season has no price difference (seed has no `price_index` and no shock); only the ≥10% bulk tier and standing progression apply.
- **SSR-10 (Low):** `supplierOrderFill` (`input-market.ts:144`) has zero callers; the inline logic in `placeInputOrder` is the live path.

No runtime probe was executed for this stage.
