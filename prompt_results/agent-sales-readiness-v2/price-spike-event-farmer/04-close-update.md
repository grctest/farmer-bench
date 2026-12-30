# 04 — Close update

**Question:** does `stepMarketPrices` apply the event bump to a new, persistent
evening close?

**Result:** the system path writes a real bumped evening close that later sales
read, but the bump is applied by `createMarketSystem` rather than
`stepMarketPrices`, and the spiked close **leaks past `expiresAtTick`** until
the next evening step.

## What works

- `stepMarketPrices` (`src/farmbench/engine/markets.ts:582`) is the evening
  close authority: it returns unchanged for non-evening phases, is idempotent
  per `lastClose`, recomputes mean-reverting prices from
  `basePricesCents`, writes the unshocked close into `basePricesCents` and
  `pricesCents`, and stamps `lastClose`.
- `createMarketSystem` wraps that step: it reads active `price_spike` records
  (`market-system.ts:480-498`), computes `spikeMultiplier` (1.32), sets
  `pricesCents = basePricesCents × spikeMultiplier` while the event is active
  (`marketAfterEvent`, `market-system.ts:519-530`), and calls
  `recordMarketClose` on a new close (`market-system.ts:532-538`). Because
  `basePricesCents` stays unshocked, the bump never compounds into the
  reverting deviation.
- `runtime-probed`: the day-3 evening close in `closeHistory` is
  `{ day: 3, pricesCents: { corn: 609, ... } }` while the unshocked base close
  is `461`; so the bumped close is persisted and readable via
  `get_market_prices` (`probes/probe-price-spike-loop.seed1.out`,
  `closeHistoryDay3`). `lastClose` advanced to `{ day: 3 }` on the evening
  tick.
- The price bump is visible before the evening close too: after the day-3
  morning tick, `pricesCents.corn` is 605 while `lastClose.day` is still 2
  (`probes/probe-price-spike-loop.seed1.out`). This matches the documented
  intent that the same close is observable on every phase of the day.

## What is broken or missing for an AI agent

1. **Stale spiked close after expiry (cash-relevant).**
   On a tick where no event is active, `createMarketSystem` sets
   `spikeMultiplier = 1` but sets `pricesCents` from
   `steppedMarket.pricesCents` (the previous spiked close) rather than from
   `basePricesCents` (`market-system.ts:519-530`). The unshocked close is only
   restored when `stepMarketPrices` next runs on an evening tick.
   `runtime-probed` (seed 1, armed day 3, window `[8, 12)`):
   - day 4 morning: `spikeMultiplier: 1`, `baseCorn: 461`, `corn: 609`;
   - day 4 evening: quote 609 and `sell_spot` settles
     `effectivePriceCentsPerUnit: 609` even though the event expired at tick 12;
   - day 5 morning: `corn: 471` after the day-4 evening close.
   (`probes/probe-price-spike-expiry.seed1.out`).
   The natural seed-7 roll shows the same leak:
   `startTick: 95, expiresAtTick: 99`, yet at day 26 morning `spikeMultiplier: 1`
   and `corn: 628` (`baseCorn: 476`), and a day-26 evening sale still settles at
   628 (`probes/probe-natural-roll.seed7.out`).
2. **`stepMarketPrices` itself knows nothing about events.** The overlay lives
   only in `createMarketSystem`. Direct callers such as
   `marketing-plan.ts:77` call `stepMarketPrices` without the event overlay,
   so forecast verification/calibration sees unshocked closes while settlement
   sees bumped closes. The documentation in `events-markets.md` says event
   spikes are applied to the unshocked close as part of the market step, which
   reads as if `stepMarketPrices` owned the overlay.
3. **The spike can appear without a new close.** Because the overlay is
   re-applied from the prior base prices on any active tick, the morning after
   a spike starts shows a bumped `pricesCents` with the previous day's
   `lastClose`. This is defensible (the docs call the close "observable on
   every phase"), but the close age is not published beside the quote.

## Fix

- Restore the unshocked close when the event is inactive: in
  `createMarketSystem`, set `pricesCents` from `steppedMarket.basePricesCents`
  whenever `spikeMultiplier === 1` (or compute `pricesCents` from
  `basePricesCents` on every tick), so expiry clears the overlay immediately.
- Extract `applyMarketEventOverlay(market, events, clock)` and call it from
  both `createMarketSystem` and any direct `stepMarketPrices` path
  (e.g. the marketing-plan forecast walk), or move event awareness into
  `stepMarketPrices` by passing the active multiplier.
- Publish `closeAgeDays` / `eventAdjusted` beside `pricesCents` in
  `get_market_prices` and the observation `market` block.

## Evidence

- `doc-verified`: `lat.md/events-markets.md#Markets and prices`,
  `lat.md/events-markets.md#Events`, `lat.md/simulation.md#Tick ordering`.
- `source-verified`: `markets.ts#stepMarketPrices`,
  `markets.ts#recordMarketClose`, `market-system.ts#createMarketSystem`,
  `market-system.ts#priceSpikeLifecycleNotices`,
  `marketing-plan.ts` (`stepMarketPrices` caller).
- `runtime-probed`: `probes/probe-price-spike-loop.seed1.out`,
  `probes/probe-price-spike-expiry.seed1.out`,
  `probes/probe-natural-roll.seed7.out`.
