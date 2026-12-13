# Stage 1 - Orientation

Does an observation tool expose limit/stop order tools and base prices with
source attribution before any sale?

**Verdict: Partially functional - limit tools and base-price provenance are visible; stop orders do not exist.**

## Evidence matrix

| Element | Detail | Evidence |
|---|---|---|
| Limit tool | `place_limit_order` (M/A/E) | `src/farmbench/tools/registry/markets.ts:366-420` |
| Base prices | `get_market_prices` returns market state with `priceProvenance` | `src/farmbench/tools/registry/observe.ts:886-900`, `src/farmbench/engine/markets.ts:536-545` |
| Lot quotes | `get_spot_quote`/sale tools quote from market state | `src/farmbench/tools/registry/quotes.ts`, `lat.md/tools.md` |
| Rested orders | readable from `state.scheduled` in the market state | `src/farmbench/engine/state/record-state.ts:63-88` |
| Stop orders | no tool, type or engine path anywhere in `src` | grep for `stop_order|stopOrder|stop_loss` returns nothing |
| Design intent | limit fills are Night work; base price provenance is catalog-backed | `lat.md/events-markets.md#Markets and prices`, `lat.md/catalog-domains.md#Products, markets, and finance` |

## Trace

The agent can place a limit order and see base prices with provenance before selling. There is no stop-order tool, so the "stop" half of the documented price surfaces cannot be exercised at all.

## What works

- Limit placement is exposed with an explicit `fillsAt: 'night_close'` contract.
- Market state carries provenance for every base price.

## What is missing

- Stop orders (LO-3).

## Fix

Either add stop/stop-limit orders to the resting-order engine or remove the stop claim from the docs.

## Evidence class

source-verified.
