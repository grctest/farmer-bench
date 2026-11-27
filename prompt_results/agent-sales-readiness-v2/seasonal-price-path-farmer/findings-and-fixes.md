# Seasonal price path farmer — findings and fixes



Ranked by severity; every finding cites a file/symbol with its live-caller chain and positive/negative regression scenarios.



### S1-01 — Medium — Volatility, mean reversion and pulse constants are unregistered code literals

`COMMON_DAILY_VOLATILITY=0.006`, `CROP_DAILY_VOLATILITY=0.012`, `DAILY_MEAN_REVERSION=0.12`, `PRE_HARVEST_PREMIUM=0.04`, `HARVEST_DISCOUNT=0.1` are module-private literals in `markets.ts:368-372` and are absent from both the catalog and the provenance registers (repository search found no other reference). The calibrated seasonal path therefore has no catalog-backed source of truth, only a code-literal fallback.

**Fix:** Move the five constants into the markets catalog with `sourceRegister` entries and thread them through `createMarketState` profiles; add a calibration band for the realized close spread.

**Positive regression:** A catalog override of harvest discount changes the quoted close on day 225 with a provenance citation.

**Negative regression:** Changing the catalog value leaves the close unchanged; test must fail after fix.

### S1-02 — Low — Stale suspicion: base prices are hard-coded in the default run

The prompt suspects `BASE_PRICES_CENTS` drives the live path. Source shows `buildStartingState` derives `marketBasePrices` and `marketBasePriceProvenance` from `catalog.crops.crops` and passes them to `createMarketState` (`scenario.ts:437-450,557`); `BASE_PRICES_CENTS` is only the no-catalog fallback (`markets.ts:189-200,358-366`). Tool-fallback paths that call `createMarketState()` with no args still use code literals.

**Fix:** Keep the fallback but document `scenario.ts#buildStartingState` as the default-run authority; add a test asserting provenance sourceId is not `code-literal` in a catalog run.

**Positive regression:** Default run quote provenance names the crop catalog.

**Negative regression:** Default run is provenance `code-literal:markets.ts#BASE_PRICES_CENTS`; test must fail.

### S1-03 — Low — Price observation exposes only the current close, not the deterministic forward path

`get_market_prices` returns `state.market ?? createMarketState()` (`tools/registry/observe.ts:831-836`), so the agent sees `pricesCents`, `priceProfiles` (peak days) and `lastClose` but not the seeded future closes. The path is replayable, not pre-quoted; pulse timing must be inferred from peak days.

**Fix:** Add a read-only `get_market_path` tool that steps `stepMarketPrices` over the remaining horizon on a cloned state without mutating live state, and label it provisional.

**Positive regression:** An agent can read projected closes for days 150/225 before selling.

**Negative regression:** No forward path is available and the agent must guess peak days; test must fail after fix.