# Stage 1 - Orientation

Fixed evidence: seed 42, current ruleset, 365 days. Ledger delta: **not re-probed**.
Status: **works** (pulse days are implicit in the profile, not labelled as holidays).

## Evidence matrix

| Gate | Evidence | Source symbol | Class |
| --- | --- | --- | --- |
| Price observation tool | `get_market_prices` returns the market state | `src/farmbench/tools/registry/observe.ts:887` | source-verified |
| Price path state | `pricesCents`, `priceProfiles`, `lastClose` | `src/farmbench/engine/markets.ts:414` | source-verified |
| Current close | `marketPrice(state, crop)` | `src/farmbench/engine/markets.ts:575` | source-verified |
| Profile peak days visible | `preHarvestPeakDay`/`harvestPeakDay` in the profile | `src/farmbench/engine/markets.ts:471` | source-verified |
| Flower units | `MARKET_PRICE_UNITS` maps flower ids to `bunch` | `src/farmbench/engine/markets.ts:254` | source-verified |

## Trace

`get_market_prices` returns the whole `MarketState`, including the per-crop price map, the seasonal profile (with peak days) and the last close. An agent can therefore see the current close and infer the pulse days from `preHarvestPeakDay`, though no field names them as holidays.

## What works

The current close and the seasonal parameters are observable before any sale.

## What is broken

There is no explicit "holiday demand calendar" readout; the agent must interpret peak days. Low friction, not ranked separately.

## Fix

Add a `seasonalPeaks` view (crop, peak day, expected factor) to the market readout.
