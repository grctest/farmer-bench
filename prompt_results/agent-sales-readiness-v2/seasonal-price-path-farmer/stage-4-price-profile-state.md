# Stage 4 - Price profile state

Question: does `createMarketState` carry base price and volatility from catalog provenance, or from hard-coded constants?

## Verdict

Partially functional. Base prices and their provenance come from the crop catalog, but volatility, mean reversion, pulse amplitudes/widths and peak days remain hard-coded and outside the provenance registers.

## Evidence matrix

| Check | Authority / exact symbol | Evidence class | Result |
| --- | --- | --- | --- |
| Catalog base prices | `scenario.ts#buildStartingState` lines 638-645 collect `crop.base_price.amount_cents` per crop | source-verified | Pass |
| Catalog provenance | Same lines 646-665 build `{sourceId: catalog:<crop>#provenance.economics, confidence, citation}` | source-verified | Pass |
| State construction | `markets.ts#createMarketState` (490-530) applies catalog base prices over the default profiles and records provenance | source-verified | Pass |
| Fallback provenance | `MARKET_BASE_PRICE_FALLBACK_PROVENANCE` (473-480), low confidence code literal | source-verified | Pass |
| Fallback base table | `BASE_PRICES_CENTS` derived from `DEFAULT_PRICE_PROFILES` (464-470) | source-verified | Pass (previous F01-2 resolved) |
| Volatility/mean reversion | `COMMON_DAILY_VOLATILITY` 0.006, `CROP_DAILY_VOLATILITY` 0.012, `DAILY_MEAN_REVERSION` 0.12 (482-484) | source-verified | **Hard-coded - F01-1** |
| Pulse amplitudes/widths | `PRE_HARVEST_PREMIUM` 0.04, `HARVEST_DISCOUNT` 0.1 (485-486), widths 45/36 (566-567) | source-verified | **Hard-coded - F01-1** |
| Peak days | `DEFAULT_PRICE_PROFILES` (343-455), documented as provisional literals | source-verified | **Hard-coded - F01-1** |
| Catalog markets domain wired | `catalog/markets.ts#loadMarketCatalog` feeds channel/tool lookups (`community.ts:133,625`, `logistics.ts:256,373,481`, `market-channels.ts:515`, `markets.ts:448`) | source-verified | Pass - the catalog is not dead data |

## Trace

`buildStartingState` derives one base price per crop from the crop catalog (skipping acre-priced and early-corn aliases) together with a provenance record, and `createMarketState` folds them into the profile table and the initial closes. So the *level* of every quote is catalog-backed. The *shape* of the path - how far and how fast it swings around that level - is not: the volatility, mean reversion, pulse amplitudes and widths, and the peak days are literals. An agent can therefore audit the base price but not why the pre-harvest premium is 4% or why the harvest discount is 10%. The markets catalog itself is live for sale channels and processors; it is not a price-path parameter source.

## Findings

- **F01-1 (Medium)** - uncalibrated path-shape literals with no provenance. See [findings-and-fixes.md](./findings-and-fixes.md#f01-1).
