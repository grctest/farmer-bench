# Stage 6 — Finance path

**Question:** does `createFinanceSystem` settle the announcement-driven price
change into a real cash or receivable effect?

## What the source shows

- `advanceMarketRhythmNight` posts no ledger entry. It rewrites
  `state.market.pricesCents`, `basePricesCents`, `closeHistory` and the
  `extendedSystems.marketRhythm` markers, and appends `MARKET_REPORT` notices
  through `appendBoundedMarketNotices`.
- Cash moves only when the agent sells afterwards: `sell_spot`
  (`src/farmbench/tools/registry/markets-tool-sell-spot.ts`) settles through
  `src/farmbench/engine/markets.ts#sellSpotLot`, which posts to `cash`/
  `crop_sales`. Limit orders settle at Night via
  `market-system.ts#settleLimitOrdersNight`, whose executed price is the
  post-repricing lot quote.
- So the report changes the *price*, not a receivable: no direct announcement
  settlement exists.

## Verdict

**Works with a gap (design limitation).** This is not a mint or a loss bug, but
an announcement effect with no automatic cash leg. An agent that does not sell
captures nothing, and there is no `receivables` posting tied to the report. The
lens "announcement-driven price change settles into cash" is only true through a
subsequent agent sale.

## Fix

Optional: surface a post-report price delta alert with an enabling `sell_spot`
hint (`src/farmbench/engine/market-rhythm.ts#marketRhythmAlerts` already has the
alert channel), so the announcement reaches the agent as an actionable signal
rather than a raw repricing.

## Evidence

Source-verified: `engine/finance-system.ts#createFinanceSystem`,
`engine/market-rhythm.ts#advanceMarketRhythmNight`,
`engine/markets.ts#sellSpotLot`, `engine/market-system.ts#settleLimitOrdersNight`.
