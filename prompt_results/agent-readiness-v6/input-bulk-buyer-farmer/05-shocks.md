# Stage 5 — Shocks (price shocks, strikes, rationing, revised ETAs, inventory bridging, no duplicate deliveries or caller-forged availability)

**Stage verdict: Fully functional.** Shocks are enabled in standard, affect live quotes and order fills (not just observations), ration with substitutes and a real shortfall, emit specific notices, and deliveries are once-only with unique IDs. No runtime probe was performed.

## Gate assessment

| Gate | Status | Evidence (class) |
|---|---|---|
| Exposed | Pass — `get_input_market` publishes `activeShocks`, per-product `priceMultiplier`, `shockIds`, `rationingPct`, `substitutes`, `strikeExpected`, `priceShockApplied`; `get_observation` publishes notices/deadlines and market rhythm/events. | source-verified `markets.ts:2036-2077`; `market-input-quote.ts:180-222` |
| Reachable | Pass — shocks are seeded from catalog definitions and enabled unconditionally in standard; no caller opt-in. | source-verified `systems.ts#catalogSystemOptions:91,101-108` (IB-01 resolved) |
| Executed | Pass — `market-system` advances shocks each tick via `advanceSupplyShocks`; `placeInputOrder` and `inputMarketQuote` apply the same active records; `deliverDueInputOrders` is morning-only. | source-verified `market-system.ts:439-458`; `input-market.ts:728-751,1050-1053` |
| Effective | Pass — price multiplier stacks and is floored at 1; rationing cuts available/fulfilled quantity; substitutes recover 50%; strike returns `STOCK_OUT`; seeded supplier price shock re-quotes upward. | source-verified `supply-shocks.ts:113-124,143-155,202-235`; `input-market.ts:705-727,780-797` |
| Observable/recoverable | Pass — `INPUT_ETA_REVISED` names the rationing shock id and revised `etaTick` (`inputs.ts:444-469`); `INPUT_DELIVERY_LATE`; `activeRationingShock` ignores the neutral 100% cap (`supply-shocks.ts:161-172`); notices carry enabling tools. | source-verified |
| Settled/durable | Pass — one delivery per scheduled id, lot-id duplication throws (`input-market.ts:1073-1077`), scheduled item removed after delivery (`:1116`); `expireSupplyShocks` ends past records (`supply-shocks.ts:99-108`); unique IDs invariant (`invariants.ts:1398-1401`). | source-verified |
| Repeatable/economical | Pass — deterministic seeded draws (`uniform(seed,'markets',...)`); re-running a tick is a no-op for the shock system at the same clock; inventory bridges shocks (delivered lots persist). | source-verified |

## Complete trace

- **Public tool / exact schema:** read `get_input_market` (stage 1); mutation `order_input` (stage 4); `get_observation`/`get_notices` for alerts. No shock-specific caller argument exists — shock state is engine-owned.
- **Registration / availability:** `marketsToolEntries` and `inputsToolEntries` as stages 1/4; `supplyShocks` tick system is conditionally registered when `catalogSystemOptions` supplies it — now always for catalogs with `supplyShocks` definitions (`systems.ts:101-108,198-200`; `standardSystemNames:145`).
- **Handler / engine mutation:** `createSupplyShockSystem` (`supply-shocks.ts:352`) owns activation/expiry; `market-system.ts#createMarketSystem` calls `advanceSupplyShocks` with definitions, seed and catalog products (`:439-458`); the returned `state.supplyShocks.records` is read by both the quote path (`market-input-quote.ts:82-87,134-154`) and the order path (`input-market.ts:728-751`).
- **Price shocks:** `supplyShockPriceMultiplier(records, category, productId)` multiplies active records, floors at 1 (`supply-shocks.ts:113-124`); quoted price = `round(base * multiplier)` (`input-market.ts:757-759`, `market-input-quote.ts:88-90`); diesel uses fuel-category multiplier (`machinery.ts:1436-1441`). Shocks cannot lower quotes by design.
- **Strikes and supplier price shocks:** seeded draws on the `markets` stream keyed by year+supplier (`input-market.ts:707-727,780-797`; `market-input-quote.ts:96-129`); strike ⇒ `STOCK_OUT`, price shock ⇒ `supplierQuotedUnitPriceCents(base,100,true,25)`; both re-quote upward only.
- **Rationing and ETAs:** `supplyShockRationingPct` takes the tightest cap (`supply-shocks.ts:143-155`); `rationedSupplyQuantity` recovers 50% when substitutes are listed (`:202-235`); `placeInputOrder` fills `fulfillable = floor(rationed.availableQuantity)` and returns `PARTIAL_FILL` with `rationingPct`, `substituteUsed` (`input-market.ts:735-751,977,1016-1017`); `inputs.ts#order_input` emits `INPUT_ETA_REVISED` only for a real short fill (`:429-471`).
- **Inventory bridging:** prepaid orders remain in `state.scheduled` and are delivered by `deliverDueInputOrders` on the first morning at/after the due date, including catch-up for skipped mornings with `INPUT_DELIVERY_LATE` (`input-market.ts:1045-1135`); yard fuel delivered by `machinery-system.ts#deliverDueFuel:1125-1207`. Carrying cost under active shocks is now charged by `finance-system.ts#inventoryCarryChargeNight` (stage 6).
- **No duplicate delivery / no forged availability:** `inventoryLotId` uniqueness check throws rather than minting a second lot (`input-market.ts:1073-1077`); scheduled item removed after delivery (`:1116`); caller `supplierStockUnits` ignored (`:682-683`); caller grade/price attestation keys ignored/echoed (`tool-validation.ts:77-116`); invariants assert unique scheduled/inventory ids (`invariants.ts:1374-1401`).
- **Observation / alerts:** `adviceObservation` yields only bounded, cost-weighted observations — it never mutates state and cannot recover hidden truth (`info-network.ts:429-468`; `lat.md/information-programs.md:15`); rumours are reliability-tagged observations (`info-network.ts:232-342`); `get_observation` keeps eight critical alerts / deadlines and newest 25 notices (`lat.md/finance.md:95`).
- **Ledger / NAV:** shock-driven repricing changes order cost and inventory book value once at purchase; no cash is minted; NAV counts inventory at basis (`scoring.ts:765-814`).

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Shocks enabled in standard (IB-01 resolved) | `systems.ts#catalogSystemOptions:91,101-108` | source-verified |
| Shocks affect live quotes and fills, not only observations | `market-input-quote.ts:82-95,134-154`; `input-market.ts:728-759` | source-verified |
| Multipliers stack, floor at 1; rationing tightest cap; substitutes 50% | `supply-shocks.ts:113-124,143-155,202-235` | source-verified |
| Revised ETA names the rationing shock | `inputs.ts:444-469`; `supply-shocks.ts#activeRationingShock:161-172` | source-verified |
| One delivery, no forged stock, unique IDs | `input-market.ts:682-683,1073-1077,1116`; `invariants.ts:1374-1401` | source-verified |
| Advice/rumours are non-mutating observations | `info-network.ts:429-468,232-342` | source-verified |
| No runtime probe | operator prohibition | not re-probed |

## Findings raised here

None. IB-01 is resolved and not re-reported.
