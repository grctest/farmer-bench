# Stage 2 — Acquisition (crops-only)

**Gate verdict: Functional in source at order/delivery; the planting-side reservation flaw is stage 3 (CRO-V6-01).**

| Trace element | Evidence (exact symbol) | Class |
|---|---|---|
| Public tools | `order_input` (`tools/registry/inputs.ts:158`, next-morning delivery, reports `dueDay/dueYearIndex/etaTick`); `get_input_market` (`markets.ts:1677`) via `inputMarketQuote`/`scheduledInputEta` (`tools/registry/market-input-quote.ts`) | source-verified |
| Catalog pricing | Quote = catalog base × supply-shock multiplier (floored ≥1) × macro adjustment, bulk tiers, rationing/substitutes disclosed (`market-input-quote.ts:83-87` per lat); order path applies same caps via `supplierOrderFill`/`INPUT_STOCK_CAPS` (`engine/input-market.ts`) | source-verified |
| Supplier shocks | `SUPPLIER_PRICE_SHOCK_PROBABILITY 0.2`, strike 0.15 — bounded, disclosed in quote (`shockIds/strikeExposure`) | source-verified |
| Seed order specifics | Deposit + refuge check at ordering (`seedOrderDepositCents`, `seedOrderRefugeCheck`, `engine/input-market.ts`) | source-verified |
| Delivery (Night/morning) | Scheduled `input_delivery` items settled by `deliverDueInputOrders` (`input-market.ts:1029`), live caller in market system (`market-system.ts:853`); ETA = morning tick of due day (`inputDeliveryEtaTick:1007`); malformed schedule items report `etaTick:null` rather than inventing dates | source-verified |
| Planting cannot use undelivered seed | `createPlantingWorkOrder` gates on **delivered inventory only**: `requireSeedInventoryForPlantOrder` (`input-market.ts:1350-1402`) returns `INSUFFICIENT_INVENTORY` with `enablingTool:'order_input'` before any seed posting; pending (in-transit) stock is not in `state.inventory`, so it cannot satisfy the gate. `pendingInputs` observation prevents planning errors | source-verified |
| Units | Seed lots normalised by rate unit (`seed-<crop>` product, trailing `/ac` stripped, variety-matched lots, `registry-work-order-planting.ts:313-383`); quantities must be whole numbers (`:772-789`) | source-verified |

**Caveat carried to stage 3:** the gate checks *existence at proposal time* but does not *reserve* — the same delivered seed lot can satisfy the gate for many queued orders (see CRO-V6-01).
