# Stage 1 - Orientation

Can the agent see commodity prices and input quotes together before deciding on a
sale?

**Verdict: Partially functional.**

## Evidence matrix

| Element | Detail | Evidence |
|---|---|---|
| Input quote tool | `get_input_market` returns `commodityMovePct`, `priceIndexId`, beta readout | `src/farmbench/tools/registry/markets.ts:1881-1932`, `src/farmbench/tools/registry/market-input-quote.ts:195-197` |
| Commodity price | market state carries crop prices | `src/farmbench/engine/markets.ts:62-75` |
| Sale quote | `spotQuoteForLot` reads market price | `markets.ts:763-814` |
| Readout | `macroCouplingReadout` returns betas | `src/farmbench/engine/input-market.ts:69-83` |
| Observation | `get_observation`/`get_markets` via registry | `src/farmbench/tools/registry.ts:130`, `:165` |

## Trace

The agent can read the live corn price (via market tools/observation) and the
input quote in the same turn. `get_input_market` reports the commodity move
percent and the commodity/energy betas for each product's price index, so the
agent can see the coupled term it is paying.

## What works

- Commodity price and input quote are both reachable before a sale/order.

## What is missing

- The readout shows `betaEnergy` but always `energyMovePct: 0`, so the agent
  cannot tell that the energy leg is inert from the payload alone.
- No single view pairs "current crop close" with "coupled input cost" and the
  resulting margin.

## Fix

Add an explicit `energyLegStatus: 'unpriced'` marker in `macroCouplingReadout`
and a margin row combining the crop close with the coupled input quote.

## Evidence class

source-verified.
