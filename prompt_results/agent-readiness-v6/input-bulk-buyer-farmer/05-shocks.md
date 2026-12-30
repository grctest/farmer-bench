# 5. Shocks

**Verdict: Partially functional.** Supply shocks are enabled in every standard run, and the price-shock, strike, and rationing paths are honest and consistent across reads and orders. Pending input orders are revalidated and refunded on rationing, and deliveries are idempotent. Gap: transport/bridge ETA delays only touch the `delivery` scheduled kind (grain bookings), not `input_delivery` or `fuel_delivery`, so input ETAs are never revised by a shock; inventory bridging relies on the agent pre-buying.

## Scope

Trace price shocks, strikes, rationing, revised ETAs, and inventory bridging without duplicate deliveries or caller-forged availability.

## Evidence matrix

| Gate | Requirement | Public surface | Handler / engine | Result | Evidence |
|---|---|---|---|---|---|
| Exposed | Shock system enabled in standard | `get_input_market.activeShocks`; `SUPPLY_SHOCK_STARTED/EXPIRED` notices | `systems.ts#catalogSystemOptions` sets `shocksEnabled = true` and returns `createSupplyShockSystem`; `createStandardSystems` wires it | **Pass (IB-01 resolved)** | `source-verified` |
| Reachable | Shock roll | `get_input_market`; observation notices | `supply-shocks.ts#rollSupplyShocks` on a new year (`advanceSupplyShocks`) | **Pass** | `source-verified` |
| Executed | Price shock on live quotes | `unitPriceCents`, `priceMultiplier`, `shockIds` | `supplyShockPriceMultiplier` in both `placeInputOrder` and `inputMarketQuote` | **Pass** | `source-verified` |
| Executed | Rationing on orders | `fulfilledQuantity`, `rationingPct`, `subtractUsed`, `PARTIAL_FILL` | `supplyShockRationingPct` + `rationedSupplyQuantity` in `placeInputOrder`; substitutes recover 50% | **Pass** | `source-verified` |
| Executed | Revalidation of pending orders | `INPUT_ETA_REVISED`? no — `SUPPLY_SHOCK_ORDER_RATIONED` / `FUEL_RATIONED` | `supply-shocks.ts#revalidateSupplyShockExposure`: reduces quantity, posts a cash refund vs `prepaid_expenses`, removes zero-qty orders | **Pass** | `source-verified` |
| Executed | Supplier strike | `strikeExpected` (quote) | `placeInputOrder` returns `STOCK_OUT` with `strike: true`; same RNG key as the quote | **Pass** | `source-verified` |
| Executed | Supplier price shock | `priceShockApplied` | `supplierQuotedUnitPriceCents(..., 100, true, 25)` (20% chance, +25%) | **Pass** | `source-verified` |
| Executed | Revised ETA | `INPUT_DELIVERY_LATE` notice; `INPUT_ETA_REVISED` on shortfill | `deliverDueInputOrders` catches up late deliveries; shock ETA delay targets `item.kind === 'delivery'` only | **Partial** | `source-verified`: `revalidateSupplyShockExposure` delay filter |
| Effective | No caller-forged availability | `supplierStockUnits` echoed in `ignoredArgs` | order path reads engine `INPUT_STOCK_CAPS` and persisted stock; caller cannot set stock | **Pass** | `source-verified` |
| Durable | No duplicate deliveries | `deliverDueInputOrders` throws on duplicate lot; `deliverDueFuel` drops duplicate schedule | unique `PO-…`/`L-PO-…` ids; one-time scheduled removal | **Pass** | `source-verified` |
| Observable | Shock visibility for buying | `get_input_market.activeShocks`, product `shockIds`, `rationingPct`; observation notices | `appendShockNotices`; `observe-alerts.ts` maps to `get_input_market` | **Pass** | `source-verified` |
| Observable | Advice / rumour | `get_advice` returns bounded error band, bias, accuracy | `info-network.ts#adviceObservation`; `market-advice.ts` | **Pass (advisory only)** | `source-verified` |
| Settled | Inventory carry under shock | nightly `storage`/`cash` posting | `finance-system.ts#inventoryCarryChargeNight` (1 bp/day, capped 100,000 c/night) | **Pass (IB-02 resolved)** | `source-verified` |

## End-to-end trace

| Step | Public surface | Registration | Handler | Engine mutation | Night/markets | Persisted state | Observation/alert | Ledger/NAV | Symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| Shock rolls | (tick) | supplyShocks system | `advanceSupplyShocks` | starts/expires records | markets tick | `state.supplyShocks.records` | `SUPPLY_SHOCK_STARTED` notice | — | `supply-shocks.ts#advanceSupplyShocks` | source-verified |
| Price shock | `get_input_market`, `order_input` | markets/inputs | `inputMarketQuote` / `placeInputOrder` | `supplyShockPriceMultiplier` | — | reads records | `priceMultiplier`, `shockIds` | quote cost | `supply-shocks.ts#supplyShockPriceMultiplier` | source-verified |
| Ration | `order_input` | inputs | `placeInputOrder` | `rationedSupplyQuantity`; `budget`-less partial fill | — | `scheduled.quantity` | `PARTIAL_FILL` | prepaid at reduced cost | `input-market.ts#placeInputOrder` | source-verified |
| Revalidate in-flight | (on shock start) | supplyShocks | `revalidateSupplyShockExposure` | reduces `scheduled.quantity`, posts refund | markets tick | `scheduled`, `ledger` | `SUPPLY_SHOCK_ORDER_RATIONED`, `FUEL_RATIONED` | cash debit / prepaid credit | `supply-shocks.ts#revalidateSupplyShockExposure` | source-verified |
| Bridge inventory | `order_input` pre-buy | inputs | `placeInputOrder` | holds stock in inventory for later | — | `inventory[]` | `get_input_market.onHand` | prepaid → inventory | `input-market.ts#placeInputOrder` | source-verified |
| Carry | (night) | finance | `inventoryCarryChargeNight` | 1 bp/day while a shock is active | `createFinanceSystem` | ledger | — | `storage` debit / `cash` credit | `finance-system.ts` | source-verified |

## Findings in this stage

- **No open High defects.** The earlier shock-enable defect (IB-01) and missing carry cost (IB-02) are resolved.
- **Medium gap (documented here, folded into IB-F05)** — ETA delay never applies to `input_delivery`/`fuel_delivery`; the schedule kind filter in `revalidateSupplyShockExposure` is `'delivery'`. The agent therefore cannot be told that an input shipment slipped after a transport/bridge shock, and the precondition `inputEta` remains the original.
- **Low** — `get_observation` shows only a `supplyShocks` presence marker, not the active list; the list is on `get_input_market` and via notices. (Not a blocker; no finding filed.)

## What was not verified

- No fixed-seed dispatcher probe was run, so the `--seed 1` shock lottery outcomes (which shock starts, when, and its size) are not claimed.
