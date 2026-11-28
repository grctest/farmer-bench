# Seasonal price path farmer — findings and fixes

Ranked by severity; every finding cites a file/symbol with its live-caller chain and positive/negative regression scenarios. Status re-derived from current source.

### S1-01 — Medium — Volatility, mean reversion and pulse constants are unregistered code literals (STILL OPEN)

`COMMON_DAILY_VOLATILITY=0.006`, `CROP_DAILY_VOLATILITY=0.012`, `DAILY_MEAN_REVERSION=0.12`, `PRE_HARVEST_PREMIUM=0.04`, `HARVEST_DISCOUNT=0.1` are module-private literals at `markets.ts:368-372`. A catalog/provenance search finds no other reference, so the calibrated path has no catalog-backed source of truth for these inputs — only the base price and provenance are catalog-derived (`scenario.ts:437-450,557`). The live callers are `markets.ts#stepMarketPrices:486-519` and `#seasonalMarketFactor:433-457`.

**Fix:** Move the five constants into the markets catalog with `sourceRegister` entries and thread them through `createMarketState` profiles (add fields to `MarketPriceProfile`); add a calibration band for realized close spread.

**Positive regression:** A catalog override of `HARVEST_DISCOUNT` changes the day-225 close with a provenance citation.

**Negative regression:** A catalog override leaves the close unchanged; test must fail after the fix.

### S1-03 — Low — Price observation exposes only the current close, not the deterministic forward path (STILL OPEN)

`tools/registry/observe.ts#get_market_prices:832-841` returns `state.market ?? createMarketState()` — `pricesCents`, `priceProfiles` (peak days), `priceProvenance`, `lastClose` — but no future closes. No `get_market_path` tool exists. The path is replayable, not pre-quoted, so an agent must infer pulse timing from `preHarvestPeakDay`/`harvestPeakDay`.

**Fix:** Add a read-only `get_market_path` tool that steps `stepMarketPrices` over the remaining horizon on a cloned state without mutating live state, and label it provisional.

**Positive regression:** An agent can read projected closes for days 150/225 before selling.

**Negative regression:** No forward path is available and the agent must guess peak days; test must fail after the fix.

## Resolved items (not open findings)

- **Base prices carry catalog provenance in the default run** — `scenario.ts#buildStartingState:437-450,557` → `createMarketState(marketBasePrices, marketBasePriceProvenance)`; `BASE_PRICES_CENTS` is fallback only. [source-verified]
- **Seeded path and pulses reach a real close** — `markets.ts#stepMarketPrices:460-535`, `#seasonalMarketFactor:433-457`; `market-system.ts#createMarketSystem:234-240` steps nightly on the evening close only. [source-verified]
- **Caller-price rejection** — `markets-tool-sell-spot.ts:194` reports `ignoredArgs`, `:365-368` uses `marketPrice` engine quote. [source-verified]
