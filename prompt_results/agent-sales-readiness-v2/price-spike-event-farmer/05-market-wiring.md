# Stage 5 — Market wiring

**Question:** does `createMarketSystem` carry the event-adjusted close onto the
live sale path?

## What the source shows

- `createMarketSystem` returns `next` with `market: marketWithHistory`; the
  dispatcher and facade hand that state to every later tool call.
- `src/farmbench/engine/markets.ts#spotQuoteForLot` reads
  `marketPrice(market, crop)` from `state.market.pricesCents` — the bumped value.
  `sellSpotLot` uses that quote as the authoritative settlement price.
- Limit orders settle in the same market-system Night pass via
  `settleLimitOrdersNight`, which reads the same `marketPrice`/`spotQuoteForLot`.
- `get_market_prices` returns the same state object, so board and sale agree.

## Verdict

**Works.** One market state feeds board, quote and settlement. No gap.

## Evidence

Source-verified: `engine/market-system.ts#createMarketSystem`,
`engine/markets.ts#spotQuoteForLot`, `#sellSpotLot`.
