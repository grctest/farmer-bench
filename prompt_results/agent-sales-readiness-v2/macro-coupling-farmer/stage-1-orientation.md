# Stage 1 - Orientation

Can the agent see commodity prices and input quotes together before deciding on a sale?

**Verdict: Functional (read side), with a misleading term.**

## Evidence matrix

| Element | Detail | Evidence |
|---|---|---|
| Commodity prices | `get_market_prices` returns the live market state (`pricesCents`, profiles, close history) | `src/farmbench/tools/registry/observe.ts:886-900`, `src/farmbench/engine/markets.ts:651-653` |
| Input quotes | `get_input_market` returns per-product quotes with `priceIndexId`, `commodityMovePct`, betas | `src/farmbench/tools/registry/markets.ts:1993-2053`, `src/farmbench/tools/registry/market-input-quote.ts:180-222` |
| Macro readout | `betaCommodity`, `betaEnergy`, `energyMovePct` | `src/farmbench/engine/input-market.ts:69-83` |
| Design intent | quote derivation documented | `lat.md/marketing-channels.md#Input market quote derivation#Product quote` |

## Trace

The board and the price tool are both `*`-phase tools, so the agent can read
the corn close and the coupled quote in the same turn. `inputMarketQuote`
reports the rounded `commodityMovePct` it actually priced with, and the beta
row from `macroCouplingReadout`, so the agent can reconstruct the coupled term
from the payload.

## What works

- Commodity price and input quote are both exposed and reachable before any
  order or sale.
- The quote names the price index and provenance of the base price
  (`basePriceProvenance`, `src/farmbench/tools/registry/market-input-quote.ts:188-190`).

## What is missing

- The readout prints `betaEnergy` next to `energyMovePct: 0`, which is
  indistinguishable from "energy reference is zero today". The agent cannot
  tell from the payload that the leg is unwired (MC-1/MC-4).

## Fix

Return `energyMovePct: null` with an `energyLegStatus: 'unpriced'` marker (or a
real energy move), and add one margin row that pairs the crop close with the
coupled input cost.

## Evidence class

source-verified.
