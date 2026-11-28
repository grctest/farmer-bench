# Seasonal price path farmer — audit index

**Overall verdict: Partially functional (source-verified).** The seeded mean-reverting path and the pre-harvest/harvest pulses are live, catalog-derived base prices reach quotes, and sales consume the engine close. But the volatility/mean-reversion/pulse constants are unregistered code literals and observation exposes only the current close, not a forward path. Economics: **not verifiable** — no runtime probe was authorized.

**Audit frame:** seed `1` (`--seed 1`) recorded, ruleset `standard`, opening `buildStartingState(catalog)` default opening, day 1 morning, horizon 365 days / 1460 phase ticks. No dispatcher probe, no `bun test`, no live model provider. Runtime behavior is **not re-probed**.

## Stage documents

- [Stage 1 — Orientation](stage-1-orientation.md)
- [Stage 2 — Seeded daily path](stage-2-seeded-daily-path.md)
- [Stage 3 — Seasonal factor](stage-3-seasonal-factor.md)
- [Stage 4 — Price profile state](stage-4-price-profile-state.md)
- [Stage 5 — Market system wiring](stage-5-market-system-wiring.md)
- [Stage 6 — Timing decision](stage-6-timing-decision.md)
- [Stage 7 — Caller-price rejection](stage-7-caller-price-rejection.md)
- [Stage 8 — Settlement and evidence](stage-8-settlement-and-evidence.md)
- [Findings and fixes](findings-and-fixes.md)

## Top current findings

| ID | Severity | Finding |
|---|---|---|
| S1-01 | Medium | Volatility, mean-reversion and pulse constants remain module-private literals, absent from catalog and provenance registers |
| S1-03 | Low | `get_market_prices` exposes only the current close; no deterministic forward path tool exists |

## Now-fixed / stale suspicions resolved

- **Base prices are NOT hard-coded in the default run** — `scenario.ts#buildStartingState:437-450,557` derives `marketBasePrices` and `marketBasePriceProvenance` from `catalog.crops.crops` and passes them to `createMarketState`; `BASE_PRICES_CENTS` is only the no-catalog fallback (`markets.ts:194-200,358-366`). The prompt's named seam is **stale/resolved**. [source-verified]
- **Seeded daily path, pulses and nightly stepping are live** — `markets.ts#stepMarketPrices`, `#seasonalMarketFactor`, `market-system.ts#createMarketSystem:234-240`. [source-verified]
- **Caller prices are ignored at sale** — `markets-tool-sell-spot.ts:194,365-368` uses `marketPrice`/engine quote with `ignoredArgs`. [source-verified]

## Evidence labels

`source-verified` = current `src/`; `committed-artifact` = dated doc evidence; `runtime-probed` = none here; `historical` = stale report lead. No runtime-success claim is made.
