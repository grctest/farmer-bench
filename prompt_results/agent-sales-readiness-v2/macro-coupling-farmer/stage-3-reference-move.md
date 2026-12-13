# Stage 3 - Reference move

Does `commodityReferenceMovePct` compute a seeded move from the actual evening
close?

**Verdict: Functional, with a reference-base caveat.**

## Evidence matrix

| Element | Detail | Evidence |
|---|---|---|
| Helper | `(marketPrice - profileBase) / profileBase * 100`, guarded for non-finite/non-positive inputs | `src/farmbench/engine/input-market.ts:99-112` |
| Live close | corn price from `state.market.pricesCents` | `src/farmbench/engine/input-market.ts:762-769`, `src/farmbench/tools/registry/markets.ts:2012-2019`, `src/farmbench/engine/machinery.ts:1514-1517` |
| Evening close | `stepMarketPrices` only steps in the evening phase and records `lastClose` | `src/farmbench/engine/markets.ts:574-647` (`:586-587` phase gate, `:646` lastClose) |
| Close history | `recordMarketClose` keeps one bounded record per day | `src/farmbench/engine/markets.ts:79-95`, caller `src/farmbench/engine/market-system.ts:516-522` |
| Profile base | `DEFAULT_PRICE_PROFILES.corn.basePriceCents = 500` | `src/farmbench/engine/markets.ts:343-350` |

## Trace

The close is real and seeded: `stepMarketPrices` mean-reverts each crop toward
`basePriceCents * seasonalMarketFactor(day)` with a common and a crop-specific
normal shock drawn from the run seed, and `MarketState.pricesCents` is the
latest close. `commodityReferenceMovePct` correctly reads that price rather
than any caller input.

The base is the caveat: the close is generated around the **seasonal target**
(`basePriceCents * seasonalMarketFactor`), but the move is measured against
the **unseasonal profile base**. `seasonalMarketFactor` spans roughly +4%
pre-harvest premium to −10% harvest discount (`src/farmbench/engine/markets.ts:547-572`,
constants at `:478-484`). At the opening, price equals profile base and the
move is 0, but by harvest a flat market still reports about −10% and prices
inputs down even though nothing "moved" beyond the calendar (MC-3).

## What works

- Real, seeded, evening-only close; no caller number enters the move.
- Guards return 0 for a missing price or profile rather than inventing a move.

## What is broken

- The reported "commodity move" blends deterministic seasonality with the
  stochastic deviation, so it is not a pure price signal. It also ignores the
  calibrated FSA reference used elsewhere for the same crops (MC-5, Low).

## Fix

Compare the close with the seasonal target (`seasonalMarketFactor` of the same
day) - or publish both `marketDeviationPct` and `seasonalFactor` separately -
so the coupled term reflects market deviation only. Document which anchor is
authoritative for coupling.

## Evidence class

source-verified.
