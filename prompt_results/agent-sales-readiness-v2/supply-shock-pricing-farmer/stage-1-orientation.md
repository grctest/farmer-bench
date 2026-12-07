# Stage 1 - Orientation

Can the agent see active supply shocks and current fuel/fertilizer quotes before
committing to a sale?

**Verdict: Fully functional.**

## Evidence matrix

| Element | Detail | Evidence |
|---|---|---|
| Public tool | `get_input_market` (domain `markets`, phase `*`) | `src/farmbench/tools/registry/markets.ts:1881-1932` |
| Registration | `marketsToolEntries` spread into the registry | `src/farmbench/tools/registry.ts:165` |
| Quote derivation | `inputMarketQuote` per catalog product | `src/farmbench/tools/registry/market-input-quote.ts:65-221` |
| Active shocks surfaced | `activeSupplyShocks` passed and returned as `activeShocks` | `markets.ts:1893-1896`, `:1928` |
| Shock ids per product | `shockIds` from `supplyShockAffectsProduct` | `market-input-quote.ts:216-220` |
| Rationing visible | `rationingPct`, `substitutes` | `market-input-quote.ts:136-137`, `:212-213` |
| Price multiplier visible | `priceMultiplier` | `market-input-quote.ts:85-89`, `:194` |
| Macro readout | `commodityMovePct`, beta readout | `market-input-quote.ts:195-197` |
| State | read-only; returns `state` unchanged | `markets.ts:1915-1931` |

## Trace

`get_input_market` reads `state.supplyShocks.records`, filters to active records
for the current clock, derives the corn commodity move from `state.market`, and
maps every catalog product through `inputMarketQuote`. Each quote reports the
base price, final unit price, the shock multiplier, rationing percent,
substitutes, active `shockIds`, stock caps, in-transit quantity and ETA. Active
shocks are also returned raw at the top level.

## What works

- The agent can see which shocks are active, which products they hit, and the
  resulting quote/rationing before ordering.
- `get_observation` also surfaces shock notices (`SUPPLY_SHOCK_STARTED` /
  `SUPPLY_SHOCK_EXPIRED`) appended by `appendShockNotices`
  (`src/farmbench/engine/supply-shocks.ts:617-654`).

## What is missing for an AI agent

- No shock-specific "opportunity" or "days remaining" field in the quote rows;
  the agent must diff `activeShocks[].expiresDay` against the clock itself.
- No output-commodity price row is shown next to the input quote (see Stage 4).

## Fix

Add `daysRemaining` and `affectedSalePriceEffect` to each quote row in
`inputMarketQuote` so the agent can plan around expiry in one read.

## Evidence class

source-verified (read-only tool path). Runtime outcome not re-probed.
