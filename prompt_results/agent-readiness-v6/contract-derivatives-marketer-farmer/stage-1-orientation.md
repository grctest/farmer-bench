# Stage 1 — Orientation

**Status: source-supported, with orientation gaps (runtime not re-probed).**

Run identity: 365-day season, 1,460 ticks; `seed` / `rulesetId` / opening scenario not exercised (source-only). All claims `source-verified`.

## Evidence matrix

| Gate | Result | Evidence | Source |
|---|---|---|---|
| Exposed | Pass | Exactly one registration for each of the five tools; provider-visible and schema exported. | `src/farmbench/tools/registry/observe.ts` (get_market_prices); `market-rhythm.ts#marketRhythmToolEntries`; `market-channels.ts#marketChannelsToolEntries`; `advanced-systems.ts#advancedSystemsToolEntries`; `profit-levers.ts#profitLeversToolEntries` |
| Reachable | Pass | No state/availability predicate; phase `*` for reads and `M/A/E` for `manage_markets`. | `src/farmbench/tools/registry.ts#availableToolsForState`, `#toolsForPhase` |
| Executed | Pass (source) | Handlers are real reads over persisted state; `manage_markets` dispatches `enable`/`calendar`/`bid`/`weight`. | `market-rhythm.ts#marketRhythmToolEntries`; `market-rhythm.ts#cashBidCents`; `market-rhythm.ts#marketRhythmStatus` |
| Effective | Pass | Prices, contracts, options and standing come from `state.market`, `state.options`, `state.extendedSystems.marketSalePaths`; caller prices never enter. | `src/farmbench/engine/markets.ts#marketPrice`; `src/farmbench/engine/options.ts`; `src/farmbench/engine/buyer-standing.ts#getBuyerStanding` |
| Observable | Partial | Reads show contracts, positions, standing and calendar; `get_profit_levers` has no options lever (F-10). | `profit-levers.ts#profitLeversToolEntries`; `src/farmbench/engine/profit-opportunities.ts#PROFIT_OPPORTUNITIES` |
| Settled/durable | n/a | Read-only stage. | — |

## Trace

- **`get_market_prices` (`*`)**: no hand-written schema (generic read keys); returns `state.market ?? createMarketState()`, which includes `pricesCents`, `priceProfiles`, `contracts`, `positions` and close history. No caller price accepted. Handler: `src/farmbench/tools/registry/observe.ts` order 19.
- **`manage_markets` (`M/A/E`, actions `enable`/`calendar`/`bid`/`weight`)**: handler in `src/farmbench/tools/registry/market-rhythm.ts` (order 114). `enable` → `enableMarketRhythm`; `calendar` → `marketRhythmStatus` + `MARKET_REPORTS`; `bid` → `cashBidCents` (seeded 2% band around engine close) and optional `spotQuoteForLot`; caller cannot supply a quote. Schedule/phase restrictions: only `M/A/E` (no Night).
- **`get_market_standing` (`*`)**: handler order 80 in `market-channels.ts`; returns `defaults`, `blacklistedBuyers`, `counterpartyStanding`, `directSales`. Derived from `state.extendedSystems.marketSalePaths`, not caller args.
- **`get_options` (`*`)**: handler order 111 in `advanced-systems.ts`; returns each `state.options.positions` row with engine-derived `underlyingPriceCents`, `intrinsicValueCents`, `markValueCents`, `maintenanceMarginPct` and `marginCallCents`; reads `state.options` and `state.market` only.
- **`get_profit_levers` (`*`)**: `profitLeversToolEntries` (order 151.5) filters `visibleValidatedProfitOpportunities(state)`; the list includes `contract_sale` (`sign_marketing_contract`) and `hedge_futures` (`buy_futures`) but **no** options hedge lever (F-10).

## Observation / next-tool

- Contract delivery and deferred-payment deadlines are surfaced by `namedDeadlines` in `src/farmbench/engine/observe-alerts.ts` with enabling tools (`schedule_delivery`, `get_contract_settlement`).
- Option expiry is surfaced with `settle_option`.
- `get_market_standing` is the recovery read for a score-band suspension; `appeal_contract_default` is advertised for a listed buyer.

## Conclusion

Orientation is wired and non-forgeable: every price, contract, position and standing read derives from persisted engine state. The only orientation friction is that option hedging is not discoverable through `get_profit_levers` and the option readout carries no physical-coverage/hedge field (ties to F-03, F-10).

