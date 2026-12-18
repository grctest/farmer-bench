# Stage 4 - Adjusted quote

**Question:** does `macroAdjustedUnitPriceCents` apply the beta to the real
supplier quote?

## The loop

Before booking, the persona compares the board quote with the base price and
the published beta terms; after booking, it checks that the order's unit price
matches the board it acted on.

## What works

`src/farmbench/engine/input-market.ts#macroAdjustedUnitPriceCents` (line 118):

- validates a non-negative safe-integer base and finite moves;
- returns the base unchanged for a `null` or unknown index;
- otherwise `max(1, round(base * (1 + (betaC * moveC + betaE * moveE) / 100)))`,
  re-asserting the safe-integer range and a 1-cent floor.

It is applied to the supplier quote after the supply-shock multiplier and
before supplier standing and bulk discounts:

- order path: `#placeInputOrder` computes `shockQuotedCents` from
  `product.base_price.amount_cents * supplyShockPriceMultiplier` (lines
  752-756), then `macroQuotedCents` (771-775), then the seeded price shock and
  standing (778-803);
- read path: `tools/registry/market-input-quote.ts#inputMarketQuote` does the
  same composition (lines 88-133).

So supply shocks and the macro move multiply rather than replace each other,
and a standing multiplier cannot mask the macro term.

## Probe

Seed-1 dispatcher probe, evening session, corn close 550c (fixture to isolate
the pass-through; base 460c -> move 19.57%):

```
board fertilizer-n: unitPriceCents 59
order fertilizer-n: unitPriceCents 59, commodityMovePct 19.57, costCents 4,779
```

Pure probe at the seeded day-225 move (-12.39%):

```
macroAdjustedUnitPriceCents(100,'fertilizer',-12.39) = 96   (0.35 beta)
macroAdjustedUnitPriceCents(120,'diesel',-12.39)     = 119   (0.1 beta, energy 0)
```

The read and order quotes agree, and the beta is actually applied.

## What is broken or missing

- **F1 (Medium):** the energy argument is never supplied by any caller, so the
  energy half of every beta is inert (see stage 2).
- No other defect: the commodity leg is applied once, on the same basis, on
  both paths.

## Fix

See F1. If an energy index is added, thread `energyMovePct` into
`macroAdjustedUnitPriceCents` at `placeInputOrder`, `inputMarketQuote` and
`dieselQuoteCentsPerL`, and keep the read/order parity asserted by the existing
honesty tests.

## Evidence

source-verified: `engine/input-market.ts#macroAdjustedUnitPriceCents`,
`#placeInputOrder`; `tools/registry/market-input-quote.ts#inputMarketQuote`.
probe (dispatch): seed-1 session, `get_input_market` + `order_input`.
probe (pure): seed-1 day-225 move.
