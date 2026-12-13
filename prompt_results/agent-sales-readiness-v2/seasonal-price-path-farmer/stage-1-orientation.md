# Stage 1 - Orientation

Question: does a price-observation tool expose the seeded price path and current evening close before any sale is attempted?

## Verdict

Fully functional. `get_market_prices` returns the persisted `MarketState`: current closes, seasonal profiles (peak days), last close, bounded close history and base-price provenance. The agent can compute the seasonal factor from the published profile before selling.

## Evidence matrix

| Check | Authority / exact symbol | Evidence class | Result |
| --- | --- | --- | --- |
| Price observation tool | `src/farmbench/tools/registry/observe.ts` `get_market_prices` (lines 886-895), phase `*`, returns `state.market ?? createMarketState()` | source-verified | Pass |
| Current closes visible | `MarketState.pricesCents` (`markets.ts:63-74`) | source-verified | Pass |
| Seasonal profile visible | `MarketState.priceProfiles` (peak days, optional unit) | source-verified | Pass |
| Current evening close visible | `MarketState.lastClose` (`{yearIndex, day}`) | source-verified | Pass |
| Price history visible | `MarketState.closeHistory`, bounded by `MARKET_CLOSE_HISTORY_LIMIT` and written by `markets.ts#recordMarketClose` (79-96) from `market-system.ts:516` | source-verified | Pass |
| Provenance visible | `MarketState.priceProvenance` from `scenario.ts:646-665` | source-verified | Pass |
| Derived seasonal context | Not published - the payload is the raw state; the agent must recompute `seasonalMarketFactor` and scan profiles | source-verified | Missing (F01-3, Low) |

## Trace

`get_market_prices` is a read-only observe entry available in every phase with no availability predicate. It forwards the whole persisted market object, so the agent sees the seeded closes, the profiles that drive the pulses, the last close stamp and the retained close history. The one friction is that it exposes raw state rather than an interpreted view: there is no `seasonalFactorToday`, `nextPeakDay` or `daysToNextPeak`, so an agent must apply the published Gaussian formula itself. That is a usability gap, not a correctness one.

## Findings

- **F01-3 (Low)** - no derived seasonal context on the price tool. See [findings-and-fixes.md](./findings-and-fixes.md#f01-3).
