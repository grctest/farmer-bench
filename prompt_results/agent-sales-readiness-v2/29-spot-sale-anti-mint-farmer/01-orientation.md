# Stage 1 — Orientation

Question: do `buildObservation` and the market reads surface lot IDs, grade and the live buyer bid
before any sale?

## What works

- **source-verified** Inventory lots are published with id, product, unit, quantity, grade and value
  through the inventory observation slice (`src/farmbench/engine/observe-views.ts`).
- **source-verified** `get_market_prices`/`get_futures_curve` read the evening close, and
  `manage_markets action:'bid'` returns a noisy read-only bid; with `lotId` it anchors to
  `spotQuoteForLot` and returns the settleable quote, unit, spread and `sell_spot` action
  (`lat.md/events-markets.md:65`).
- **source-verified** The lot redirect (`cropSaleRedirectFor`) tells the agent which sale tools accept
  the lot's unit before it tries (`lat.md/marketing-channels.md#Crop sale redirect`).

## What is missing for an agent

- **source-verified** The bid readout is advisory and not the price the sale will settle at (the sale
  recomputes the quote with destination standing and advice); the agent cannot see the final
  friction-inclusive proceeds before selling.
- **source-verified** The friction (spread + fee + slippage) is not shown in the pre-sale quote, only
  charged after settlement (`markets-tool-sell-spot.ts:790-820`).

Fix: include the estimated friction and the destination standing multiplier in the pre-sale quote.
