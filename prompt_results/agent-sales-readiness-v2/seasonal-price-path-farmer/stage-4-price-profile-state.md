# Stage 4 — Price profile state

## Claim under audit

Does `createMarketState` carry base price and volatility from catalog provenance, or from hard-coded constants?

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `createMarketState:376-416` | source-verified | merges catalog `basePricesCents` into `DEFAULT_PRICE_PROFILES`; records per-crop provenance or `MARKET_BASE_PRICE_FALLBACK_PROVENANCE` |
| `scenario.ts#buildStartingState:437-450,557` | source-verified | derives `marketBasePrices`/`marketBasePriceProvenance` from `catalog.crops.crops` and calls `createMarketState(...)` |
| `markets.ts#BASE_PRICES_CENTS:194`, `#DEFAULT_PRICE_PROFILES:247` | source-verified | no-catalog fallback (corn 500c, soybean 1200c); S1-02 stale suspicion |
| Volatility/mean-reversion constants | source-verified | literals at `:368-372` — S1-01 |
| Runtime probe | not re-probed | no dispatcher probe authorized |

## End-to-end trace

| Gate | Public tool / action + schema | Registration & availability | Handler → engine mutation | Night / scheduler caller | Persisted state / invariant | Observation / alert | Ledger / NAV / standing | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Effective | opening state | `buildStartingState` | market state carries catalog prices + provenance | evening steps | `state.market.priceProvenance` | `get_market_prices` exposes provenance | quotes carry provenance | `scenario.ts:437-450,557`, `markets.ts#createMarketState` | source-verified |

The named suspect seam ("base prices hard-coded") is **resolved**: the default run's base prices and provenance are catalog-derived. The remaining unproven part is volatility/mean reversion/pulse constants (S1-01). Tool-fallback paths calling `createMarketState()` with no args still use literals, but that is not the default run.

## Verdict

**Partially functional (source)** — base prices catalog-backed; volatility literals. Runtime not re-probed.

## Regression scenarios

Positive: a default run's quote provenance names the crop catalog. Negative: provenance is `code-literal:markets.ts#BASE_PRICES_CENTS`; test must fail.

## Audit frame

Seed `1` (`--seed 1`), ruleset `standard`, default opening, horizon 365 days / 1460 ticks. No runtime probe.
