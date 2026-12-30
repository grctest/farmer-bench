# 1. Orientation

**Verdict: Partially functional.** Input quotes, macro readouts, stock, ETAs, shock state, and fuel/tank reserves are readable before buying, but `get_observation` miscounts pending input deliveries (IB-F06) and the input quotes are only on `get_input_market`, not in the observation.

## Scope

Trace `get_input_market`, `get_observation`, and machinery/fuel reads: are current quotes, macro signals, stock, tank reserves, incoming deliveries, and shock warnings visible before buying?

## Evidence matrix

| Gate | Requirement | Public surface (schema) | Handler / availability | Engine / state | Result | Evidence |
|---|---|---|---|---|---|---|
| Exposed | Exactly one registry entry, correct phase/domain, provider-visible | `get_input_market` (filters `cursor, days, eventId, from_day, inputProductId, limit, mode, supplier_id, to_day, year_index, zone_id`, plus `dry_run`), domain `markets`, phase `*` | `markets.ts` order 74; `TOOL_REGISTRY` name index; no placeholder | — | **Pass** | `source-verified`: exported schema enumerated from `exportToolSchemas()`; one entry |
| Exposed | Fuel/machinery reads | `get_observation` (phase `*`), `get_machinery_status` (phase `*`), `refuel` (phase `M/A/E`) | `observe` / `machinery` registries | — | **Pass** | `source-verified` |
| Reachable | No hidden prerequisites | `get_input_market` and `get_observation` have no `available`/`prerequisite` predicates | `availableToolsForState` admits by phase + `isAgentAdmitted` | phase `*` | **Pass** | `source-verified`: `registry.ts#availableToolsForState` |
| Observable | Current input quotes | per-product: `unitPriceCents`, `priceMultiplier`, `supplierStandingPriceMultiplier`, `priceShockApplied`, `strikeExpected`, `commodityMovePct`, `betaCommodity`, `betaEnergy`, `energyMovePct`, `bulkDiscounts`, `discountCents`, `capUnits`, `onHand`, `inTransit`, `etaDay/etaYearIndex/etaTick`, `available`, `rationingPct`, `shockIds` | `market-input-quote.ts#inputMarketQuote` | reads `state.market`, `state.supplyShocks`, `state.scheduled`, `state.extendedSystems.inputMarket` | **Pass (energy term dead, IB-F04)** | `source-verified`: `input-market.ts#macroCouplingReadout` returns `energyMovePct: 0` |
| Observable | Macro signal | `commodityMovePct` and betas; no corn price/baseline published | `inputMarketQuote` | calls `commodityReferenceMovePct(corn, profile base)` | **Partial** | `source-verified` |
| Observable | Stock / incoming deliveries | `onHand`, `inTransit`, `eta*`, `capUnits`, `available`; plus `scheduledInputOrders`, `inputOrdersInTransitCents` from `inputMarketExtras` | `input-market.ts#inputMarketObservation`; `#inputOrdersInTransitCents` | filters `scheduled.kind === 'input_delivery'` | **Pass** | `source-verified` |
| Observable | Tank reserves / yard / machinery | `get_observation.fuel`: `yardDieselL`, `yardCapacityL`, `machines[].{fuelL,reserveL,usableFuelL,lowReserve,alertCode}`, `pendingDeliveries`, `quoteCentsPerL`, `deliveryFeeCentsPerL`, `elevatorPumpPremiumCentsPerL`, `bulkTiers`, `enablingTool`; `get_machinery_status` per-machine `fuelTankL`, `fuelReserveL`, `lowReserve` | `observe.ts#buildObservation` (fuel block); `registry/machinery.ts` | `lowFuelReserveObservation`, `dieselQuoteCentsPerL` | **Pass** | `source-verified` |
| Observable | Shock warnings | `get_input_market.activeShocks` + per-product `shockIds` + `rationingPct`; `state.notices` codes `SUPPLY_SHOCK_STARTED/EXPIRED` routed to `get_input_market` | `supply-shocks.ts#appendShockNotices`; `observe-alerts.ts` notice→tool map | `state.supplyShocks.records` | **Pass** | `source-verified` |
| Observable | Pending input deliveries in observation | `get_observation.logistics.pendingInputs` | `observe.ts#buildObservation` line 468 | filters `item.kind === 'input_order'` — **no such kind exists** | **Fail (IB-F06)** | `source-verified`; `placeInputOrder` writes `kind: 'input_delivery'` |
| Observable | Alerts | `FUEL_RESERVE_LOW` and `FUEL_GELLING_RISK` mapped to `refuel`; seed shortage alert `SEED_INVENTORY_SHORTAGE` | `observe-alerts.ts`; `inputMarketObservation` | `lowFuelReserveObservation`; `requireSeedInventoryForPlantOrder` | **Pass** | `source-verified` |
| Observable | Caller filters | Unsupported board filters are echoed in `ignoredArgs` rather than silently narrowing | `markets.ts` `ignoredMarketReadArgs` | — | **Pass** | `source-verified` |
| Effective | Quote/order parity | Same shock multiplier, macro coupling, standing multiplier, and seeded strike/price-shock draws | `inputMarketQuote` vs `placeInputOrder` | same RNG keys (`supplier_strike:` / `supplier_price_shock:`) | **Pass** | `source-verified` |
| Recoverable | Non-destructive reads | Read paths never mutate | `invoke` returns `{ state, code, data }` with original `state` | — | **Pass** | `source-verified` |

## End-to-end trace

| Step | Tool / action | Registration & availability | Handler | Engine mutation | Night/scheduler | Persisted state | Observation/alert | Ledger/NAV | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| Read input board | `get_input_market` | `markets`, phase `*`, read-only via `get_` prefix | `markets.ts` order 74 | none | none | reads `market`, `supplyShocks`, `scheduled` | returns quotes + `activeShocks` + `marketStatus` + `inputMarketExtras` | none | `registry/markets.ts`; `market-input-quote.ts#inputMarketQuote`; `input-market.ts#inputMarketObservation` | source-verified |
| Read farm state | `get_observation` | `observe`, phase `*` | `observe.ts#buildObservation` | none | none | reads state | fuel block, logistics, alerts | none | `engine/observe.ts#buildObservation` | source-verified |
| Read machine oil/fuel | `get_machinery_status` | `machinery`, phase `*` | `registry/machinery.ts` | none | none | reads machines | per-machine fuel/reserve | none | `engine/machinery.ts#lowFuelReserveObservation` | source-verified |
| Incoming input visibility | `get_input_market` extras | same | `market-input-read.ts#inputMarketExtras` | none | none | `scheduledInputOrders`, `inputOrdersInTransitCents` | correct (`input_delivery`) | none | `input-market.ts#inputOrdersInTransitCents` | source-verified |
| Incoming input visibility (observation) | `get_observation.logistics` | same | `buildObservation` | none | none | **wrong kind filter** | `pendingInputs` omits inputs | none | `observe.ts#buildObservation` | source-verified (IB-F06) |

## Findings in this stage

- **IB-F06 (Medium)** — `logistics.pendingInputs` filters `item.kind === 'input_order'`; the scheduled kind is `'input_delivery'`. Incoming input orders are never counted in `get_observation`, and the enabling tool points at `schedule_delivery` instead of `get_input_market`.
- **IB-F04 (Medium)** — `get_input_market` publishes zero energy terms while the beta table implies non-zero energy coupling.

## What was not verified

- No fixed-seed dispatcher probe was run, so the actual read payload for `--seed 1` was not observed. Every claim above is `source-verified`.
