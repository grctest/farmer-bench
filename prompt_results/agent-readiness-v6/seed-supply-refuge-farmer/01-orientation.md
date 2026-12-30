# 01 — Orientation

Stage verdict: **Partially functional** (source-verified).

The agent can see input prices, supplier standing multipliers, supplier strike/price-shock flags, stock caps, in-transit exposure, pending deliveries/ETAs and (via `get_input_market`) the derived seed-shortage alerts before planting. Two read defects remain: one observation field filters a scheduled kind that never exists, and seed-shortage alerts are not surfaced by `buildObservation` itself.

## Complete trace

| Field | Value | Evidence class |
|---|---|---|
| Public tool | `get_input_market` (domain `markets`, action `get_input_market`, phase `*`), registered via `marketsToolEntries` at `src/farmbench/tools/registry/markets.ts:2530` | source-verified |
| Registry / admission | `TOOL_REGISTRY` built from `marketsToolEntries` (`src/farmbench/tools/registry.ts:170`); `providerVisibleTools` (`:1006`) admits it (no `placeholder`, no `agentSafe:false`) | source-verified |
| Availability predicate | `availableToolsForState` (`src/farmbench/tools/registry.ts:1092`): phase `*`, no `available`/`prerequisite`; always admitted | source-verified |
| Handler | `invoke` closure in `marketsToolEntries → get_input_market` (`markets.ts:2530-2580`), delegates quote derivation to `inputMarketQuote` (`src/farmbench/tools/registry/market-input-quote.ts:65`) and extras to `inputMarketExtras` (`src/farmbench/tools/registry/market-input-read.ts:40`) | source-verified |
| Dispatcher | `validateToolArgs` (`src/farmbench/runner/tool-validation.ts:252`) → `invokeToolCore` (`src/farmbench/runner/dispatcher.ts:1124`) with generated fallback schema (`fallbackInputSchema` `registry.ts:449`, `additionalProperties:false`) | source-verified |
| Engine read | `state.market.pricesCents`/`priceProfiles` via `commodityReferenceMovePct` (`input-market.ts:104`), `activeSupplyShocks` (`supply-shocks.ts:88`), `supplyShockPriceMultiplier/rationingPct/substitutes` (`supply-shocks.ts:113/143/175`), `getInputSupplierReputationScore` (`reputation.ts:372`), `inputAvailability` (`input-market.ts:176`) | source-verified |
| Persisted state | `state.scheduled` input deliveries, `state.inventory`, `state.extendedSystems.inputMarket.stock` (never written in standard runs; falls back to `INPUT_STOCK_CAPS`), `state.supplyShocks.records` | source-verified |
| Observation | `buildObservation` publishes `logistics.pendingInputs` (`observe.ts:467`) and a top-level `pendingInputs` from `observe-views.ts:7011,7440`; `seedShortageAlerts` only via `inputMarketObservation` (`input-market.ts:1577`) in `get_input_market` extras | source-verified |
| Ledger / NAV | Read-only: `inputOrdersInTransitCents` values prepaid; NAV prices `prepaidExpenses` at par and `inventory` at basis (`scoring.ts:911,852`) | source-verified |

### Exposed arguments

`get_input_market` declares no hand-written schema; `fallbackInputSchema` narrows to read-allowed keys. The handler ignores (and echoes) `supplier_id/supplierId`, `inputProductId/input_product_id`, `limit`, `cursor`, `from_day/fromDay`, `to_day/toDay`, `year_index/yearIndex`, `zone_id/zoneId` via `ignoredMarketReadArgs` (`market-input-read.ts:20`). Evidence class: source-verified.

### What a quote exposes (per product)

| Field | Source | Evidence class |
|---|---|---|
| `unitPriceCents`, `supplierStandingPriceMultiplier`, `priceShockApplied`, `strikeExpected` | `inputMarketQuote` (`market-input-quote.ts:65-170`) | source-verified |
| `bulkDiscounts`, `discountCents`, `capUnits`, `available` | `inputMarketQuote` | source-verified |
| `onHand`, `inTransit`, `etaDay/etaYearIndex/etaTick` | `inputMarketQuote` | source-verified |
| `rationingPct`, `substitutes`, `strikeExposure`, `priceShockEvents`, `shockIds` | `inputMarketQuote` | source-verified |
| `activeShocks`, `marketStatus.rhythm`, `marketStatus.events` | `get_input_market` handler | source-verified |
| `inputOrdersInTransitCents`, `scheduledInputOrders`, `seedShortageAlerts`, `refugeTerms` | `inputMarketExtras` (`market-input-read.ts:40`) | source-verified |

## Evidence matrix

| Gate | Result | Evidence class |
|---|---|---|
| Exposed — one registration, phase/domain correct, provider-visible | Pass | source-verified |
| Reachable — no hidden state, no prerequisite, no caller-forged values | Pass | source-verified |
| Executed — validation/normalization route to real handler | Pass (static) | source-verified |
| Effective — reads derive from persisted truth | Pass for quotes/shocks/standing; **stock read limited** | source-verified |
| Observable — stock, quotes, ETAs, shocks visible before planting | Pass with defects: `logistics.pendingInputs` is always 0; `seedShortageAlerts` not in `buildObservation` | source-verified |
| Settled/durable | Pass (read-only, no settlement) | source-verified |
| Repeatable/economical | Read is stateless and repeatable | source-verified |

## Findings in this stage

- **SSR-07 (Medium):** `observe.ts:467` filters `item.kind === 'input_order' || item.kind === 'fuel_delivery'`. `input_delivery` is the only kind written by `placeInputOrder` (`input-market.ts:910`) and by invariants (`invariants-extra.ts:865`). Because `logistics.pendingInputs` can never see an `input_order`, it always reports 0, contradicting `observe-views.ts:7011`'s correct `pendingInputs` list.
- **SSR-06 (Medium, read side):** `inputMarketQuote` computes `onHand` only for `lot.productId === product.id`; variety seed lots are stored as `seed-<crop>::<variety>` (see `seedProductIdForVariety` use in `inputs.ts:240`), so their on-hand is invisible on the base product quote. `available` is `capUnits`-based and never subtracts `onHand`/`inTransit`, so there is no committed-inventory drawdown.
- **SSR-11 (Low, read side):** every seed product has `price_index: null`; `macroAdjustedUnitPriceCents` passes through unchanged and `commodityMovePct` is discarded, so seed quotes are static.

No runtime probe was executed for this stage.
