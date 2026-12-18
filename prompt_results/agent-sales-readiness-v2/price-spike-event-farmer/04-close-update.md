# Stage 4 - Close update: does `stepMarketPrices` apply the spike to a new, persistent evening close?

## What the code does

- `src/farmbench/engine/markets.ts#stepMarketPrices` runs only on the evening
  phase (`if (phase !== 'evening') return state`) and is idempotent within a day
  via `lastClose`. It mean-reverts from `state.basePricesCents ??
  state.pricesCents` and returns `pricesCents` = the **unshocked** close,
  `basePricesCents` = the same value, and `lastClose = {yearIndex, day}`.
  It contains no event logic at all.
- `src/farmbench/engine/market-system.ts#createMarketSystem` is the event
  layer: it reads active `price_spike` events from `source.events`, steps the
  market, then writes `pricesCents = basePrices * spikeMultiplier` and
  `spikeMultiplier` into the persisted `MarketState`. On a new close it also
  calls `recordMarketClose`, which appends the **spiked** prices to
  `closeHistory` (`src/farmbench/engine/markets.ts#recordMarketClose`).

## Probe results (seed 1, armed event)

Armed `price_spike` at day 1 morning (`startTick 0`, `expiresAtTick 4`), three
phases driven through `endPhase`, then read:

```
clock night day 1
plain corn 462   lastClose {yearIndex:0, day:1}
armed corn 610   base 462   spike 1.32   lastClose {yearIndex:0, day:1}
armed closeHistory last corn 610 (day 1)
after one more day: spike 1, corn 458
```

A morning-start event read at the *next* evening (6 phases):

```
clock evening day 2
quoteCorn 610   base 462   spike 1   closeHistory [[1,610]]
```

## What works

- The spike is applied to the unshocked close, so it never compounds into the
  mean-reverting deviation (the doc claim in
  `lat.md/events-markets.md#Markets and prices` is true).
- The bumped close is persisted in state, survives the phase, and later sale
  reads see it (`spotQuoteForLot` -> `marketPrice` -> `pricesCents`).
- Close idempotency (`lastClose`) prevents a second close in one day.

## What is broken or missing for an AI agent

1. **`spikeMultiplier` goes stale and contradicts `pricesCents`.** After the
   event expires, `createMarketSystem` recomputes `spikeMultiplier = 1` every
   tick but `stepMarketPrices` does not recompute `pricesCents` outside the
   evening, so the spiked close remains current until the next evening close.
   The probe shows `pricesCents.corn = 610`, `basePricesCents.corn = 462`,
   `spikeMultiplier = 1` at evening day 2. The field is documented as "Active
   price-spike multiplier applied to the unshocked close"
   (`src/farmbench/engine/markets.ts#MarketState`), so it lies for up to a day.
   An agent that watches `spikeMultiplier` (or `marketEventReadout.active`)
   will think the spike is over while the high price is still sellable.
2. **Two close authorities.** `src/farmbench/engine/marketing-plan.ts`
   (`marketClosesForDay`, line 77) calls `stepMarketPrices` directly to replay
   closes; that path has no event overlay, so it disagrees with the
   `closeHistory` that `recordMarketClose` wrote on a spike day.
   `realizedMarketPriceCents` prefers the recorded (spiked) history, so
   forecast verification and plan evaluation can score against a price the
   replay path never produces.
3. **Report-night repricing mixes with the overlay.**
   `src/farmbench/engine/market-rhythm.ts#advanceMarketRhythmNight` steps both
   `pricesCents` (spiked at that point) and `basePricesCents` by the report bps
   and records a new close. The next evening re-derives from the base, so the
   report is applied to the spike transiently and the close history gains a
   report-and-spike entry - consistent only because the base also moved.

## How to fix

- Move the event overlay into `stepMarketPrices` (or a shared
  `applyPriceEventOverlay(market, events)` called by every close writer) so
  `spikeMultiplier` and `pricesCents` are always written together, and reset the
  overlay at expiry.
- Alternatively, keep the overlay in `createMarketSystem` but have
  `marketing-plan.ts#marketClosesForDay` replay through the same function
  (pass events) instead of calling `stepMarketPrices` directly.
- Do not record the event-adjusted price in `closeHistory`, or tag the record
  with `spikeMultiplier` so forecast verification can exclude event days.
