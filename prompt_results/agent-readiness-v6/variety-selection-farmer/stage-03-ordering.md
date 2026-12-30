# 3. Ordering

**Scope:** `order_input` (`M/A/E`) seed ordering by `product`/`item`, `quantity`/`qty`, optional
`variety`/`varietyId`/`variety_id` and refuge args; verify next-morning delivery, deposit, refuge gate,
variety stock window, supplier shock/strike, stock caps, COD and `pendingInputs` before planting.

**Evidence baseline:** `source-verified`; seed none; ruleset `realism_v1`; horizon 365 days; no
dispatcher probe.

## Evidence matrix

| Check | Exact symbol | Evidence class | Result |
|---|---|---|---|
| `order_input` registry once, phase `M/A/E`, provider-visible | `registry/inputs.ts#inputsToolEntries` (154), `providerVisibleTools` | source-verified | Pass |
| Provider schema admits product/qty/variety/refuge aliases | `inputActionSchema('order_input')` → `fallbackArgKeysFor` (`input-schema-fallbacks.ts`) | runtime-probed (pure boundary read) | Pass (`product`/`product_id`/`item`, `quantity`/`qty`, `variety`/`variety_id`, `refuge`/`refuge_acres`/`refuge_total_acres`/`total_acres`) |
| Seed product lookup + supplier | `placeInputOrder`, catalog `products`/`supplier_policies` | source-verified | Pass (unknown → `UNKNOWN_ID`) |
| Variety is validated for crop and catalog/engine membership | `inputs.ts` 205–250; `UNKNOWN_ID`/`VALIDATION_ERROR` | source-verified | Pass |
| Variety-encoded product id | `catalog/varieties.ts#seedProductIdForVariety` → `seed-<crop>::<variety>` | source-verified | Pass |
| Variety stock window | `varietyOrderAvailability` called at 226; **only** `varietyId`, `orderDay` passed | source-verified | Partial — sell-out branch unreachable (F-VS-08) |
| Variety pricing (premium/early discount) | `applyPremiumMultiplier(base, premiumPct - availability.discountPct)` | source-verified | Pass |
| Next-morning delivery ETA | `supplier.delivery === 'next_morning'` → `leadDays = 1`; `etaTick = inputDeliveryEtaTick` | source-verified | Pass |
| Delivery applied on morning tick | `engine/input-market.ts#deliverDueInputOrders` ← `engine/market-system.ts:1008` | source-verified | Pass |
| Deposit (seed only) | `seedOrderDepositCents` (10%, returned in `data.depositCents`) | source-verified | Pass |
| Refuge gate | `refugeOrderGate` at `inputs.ts:328` and `placeInputOrder:635`; `REFUGE_REQUIRED`/`REFUGE_SHORTFALL` | source-verified | Pass for signed programmes; readout issue F-VS-05 |
| Refuge readout reflects state | `placeInputOrder` calls `seedOrderRefugeCheck` without state/policy/productId | source-verified | **Fail** — `refugeChecked:false` after a state gate pass (F-VS-05) |
| Supplier strike (seeded, 15%) | `SUPPLIER_STRIKE_PROBABILITY`; `uniform(seed,'markets',day,key)` → `STOCK_OUT {strike:true}` | source-verified | Pass |
| Supplier price shock (seeded, 20%, +25%) | `SUPPLIER_PRICE_SHOCK_PROBABILITY`, `SUPPLIER_PRICE_SHOCK_PCT`, `supplierQuotedUnitPriceCents` | source-verified | Pass |
| Stock caps / partial fill | `INPUT_STOCK_CAPS` 274; `inputAvailability` + `supplyShockRationingPct` → `PARTIAL_FILL` | source-verified | Pass |
| `supplierOrderFill` helper is live | only tests reference it (F-VS-06) | source-verified | **Fail** — dead helper |
| COD gate for low credit rating | `supplierRequiresCashOnDelivery`; handler remaps `INSUFFICIENT_FUNDS` → `COD_REQUIRED` | source-verified | Pass |
| Partial-fill ETA-revision notice | handler emits `INPUT_ETA_REVISED` + `activeRationingShock` | source-verified | Pass |
| `pendingInputs` on observation | `observe-views.ts:7011` filters `input_delivery` | source-verified | Pass (top-level); `v6.logistics.pendingInputs` wrong kind (F-VS-10) |
| `pendingInputs` visible before planting | `get_input_market` returns `scheduledInputOrders` + `inputOrdersInTransitCents` | source-verified | Pass |
| Cancel/refund | `cancel_input_order` → `cancelInputOrder`; seed fee = 10% `seedOrderCancellationFeeCents(amount,true)`, others full refund | source-verified | Pass |
| Cancel is idempotent / supplier standing once | `input_supplier_cancelled:<orderId>` marker | source-verified | Pass |
| Ledger settlement | prepaid debit/cash credit on order; inventory/prepaid on delivery; cash/expense on cancel | source-verified | Pass |
| Invariant on scheduled deliveries | `invariants-extra.ts#assertScheduledInputDeliveries` (858–890) | source-verified | Pass |

## Complete trace

### Public tool surface

| Tool | Order / domain / phase | Schema | Handler | Availability |
|---|---|---|---|---|
| `order_input` | 51 / inputs / `M/A/E` | `inputActionSchema('order_input')`: closed, includes `product`/`product_id`/`item`, `quantity`/`qty`, `supplier`, `supplierStockUnits`, `variety`/`variety_id`, `refuge`/`refuge_acres`, `refuge_total_acres`/`total_acres`, `savedSeed`/`saved_seed`, `traitLicensed`, `germTested`, `germinationPct`, `storageCondition`, `harvestYear` | `registry/inputs.ts` (154–430) | `isAgentAdmitted`; phase `M/A/E`; no `available`/`prerequisite` |
| `cancel_input_order` | 51.2 / inputs / `M/A/E` | generated: `orderId`/`order_id` | `inputs.ts` (503) → `cancelInputOrder` | always (phase) |
| `get_input_market` | read / inputs / `*` | read schema | `markets.ts:2584` → `inputMarketExtras` | always |

### Engine + observation

- `order_input` resolves product/supplier from the loaded catalog, validates a named variety
  (`catalogVariety ?? engineVariety`, crop-compatible), re-encodes the product id, computes a
  premium-adjusted unit price, and calls `placeInputOrder`.
- `placeInputOrder` enforces category/supplier, seed refuge gate, integer quantity, stock cap +
  availability, seeded strike, supply-shock rationing/substitutes, seeded price shock, macro
  adjustment, supplier-standing multiplier, bulk discount, saved-seed 0.3× price and cash, then
  posts `prepaid_expenses`/`cash` and appends a `scheduled` `input_delivery` item carrying the minted
  `SeedLotState` and `specialtyIdentity` (including attestation).
- `deliverDueInputOrders` (morning only) converts due `input_delivery` items into real inventory lots
  and posts `inventory`/`prepaid_expenses`, stamping an `INPUT_DELIVERY_LATE` notice when late.
- `cancelInputOrder` refunds the prepaid total less the seed restocking fee, posts the ledger entry,
  removes the schedule item, files `INPUT_ORDER_CANCELLED`, and docks supplier standing once.

### Persisted state / invariants

- `FarmState.scheduled` (`kind:'input_delivery'`), `inventory`, `ledger`, `finance.cashCents`,
  `programsState.applications` (cancel marker), `notices`.
- `invariants-extra.ts` validates input-delivery shape (positive integer quantity/amount, non-empty
  product/lot/supplier/unit, valid due day/year).

### Observation / alert

- `get_input_market` spreads `inputMarketObservation` (`inputOrdersInTransitCents`,
  `scheduledInputOrders`, `seedShortageAlerts` with `enablingTool: 'order_input'`) and
  `refugeTerms {requiredRefugePct: 0.2, enablingTool: 'order_input'}`.
- `Observation.pendingInputs` lists `input_delivery` orders by due day. `SEED_REFUGE_SHORTFALL` is
  appended as a notice when a caller-attested shortfall is recorded.

### Ledger / NAV

- Order: debit `prepaid_expenses`, credit `cash` (cost = unitPrice × fulfilable − discount; or saved
  seed share). Delivery: debit `inventory`, credit `prepaid_expenses`. Cancel: debit `cash` (refund)
  + `marketing` (fee), credit `prepaid_expenses`. Prepaid and inventory are NAV buckets.

## Stage verdict

**Functional in source** for the ordering path: pricing, seeded supplier risk, stock caps, partial
fills, next-morning delivery, COD, deposit/refund and cancellation all have live handlers and ledger
postings. Open issues are the misleading `refugeChecked` readout (**F-VS-05**, Medium), the dead
`supplierOrderFill` helper (**F-VS-06**, Low), the unreachable variety sell-out branch
(**F-VS-08**, Low) and the `v6.logistics.pendingInputs` kind mismatch (**F-VS-10**, Low). No runtime
probe was performed.
