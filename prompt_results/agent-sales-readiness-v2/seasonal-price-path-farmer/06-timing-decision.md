# Stage 6 — Timing decision

**Question:** can the agent observe a pulse and place a sale whose realized
close is the engine quote, not a passed-in number?

## What the source shows

- The agent reads the close through `get_market_prices`
  (`src/farmbench/tools/registry/observe.ts#observeToolEntries`) and the
  observation market slice from `src/farmbench/engine/observe.ts#buildObservation`.
- `src/farmbench/tools/registry/markets-tool-sell-spot.ts#sellSpotToolEntries`
  registers `sell_spot` in phase `E` (evening), so the sale happens after the
  evening close that set the day's price.
- `src/farmbench/engine/markets.ts#spotQuoteForLot` derives the quote from
  `marketPrice(market, crop)` plus grade, lot quality and buyer standing; the
  tool calls it and `sellSpotLot` posts the proceeds.
- `manage_markets action=bid` (`src/farmbench/tools/registry/market-rhythm.ts`)
  gives a noisy daily bid around the same close/lot quote with
  `bidBasis: 'market-close'` or `'lot-quote'`, so the agent can compare bid and
  close before selling.

## Verdict

**Works.** Pulse observation and sale are both on the same persisted close, and
`sell_spot` is evening-only, matching the close cadence. Timing edge is real but
the agent must hold inventory to the pulse; no seasonal advisory is pushed into
observation beyond the raw path.

## Evidence

Source-verified: `markets-tool-sell-spot.ts#sellSpotToolEntries`,
`markets.ts#spotQuoteForLot`, `market-rhythm.ts#cashBidCents`.
