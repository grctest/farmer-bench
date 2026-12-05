# 04 · Close update — does `stepMarketPrices` apply the bump to a new persistent close?

**Verdict: PARTIAL — bump is applied by `createMarketSystem`, not by `stepMarketPrices`; silent off-evening (F-02)** `[source-verified]`

## What `stepMarketPrices` does with spikes: nothing

`stepMarketPrices` (`engine/markets.ts:467-541`) has no spike logic. It reads the
**unshocked** base (`state.basePricesCents ?? state.pricesCents`, :503) so spikes
never compound into the mean-reverting deviation, and writes fresh
`pricesCents = basePricesCents = newClose` on evening ticks (:535-540).

## Where the bump actually happens

`createMarketSystem.run` (`engine/market-system.ts:330-404`):

1. Detects active spikes: window-filtered `price_spike` events **or**
   `isEventActive(source.events,'price_spike',clock.ticks)` (`:330-338`) — the
   union catches events rolled earlier the same tick (events system runs first).
2. Steps prices (evening-only writes), computes `spikeMultiplier` (stage 03).
3. Overlays: `pricesCents[crop] = round(basePrices[crop] × multiplier)` for
   **all** crops, `basePricesCents` untouched, `spikeMultiplier` persisted on
   market state (`:367-385`).
4. Notice `PRICE_SPIKE_CLOSE` **only if** `newClose` (this tick produced the
   evening close) (`:346-350,386-404`).

## Persistence semantics (verified by tracing state flow)

- Trigger at evening tick: bump lands on the new close; the bumped
  `pricesCents` persists through next day's morning/afternoon market ticks
  (non-evening step returns state as-is; with multiplier back to 1 the overlay
  keeps `steppedMarket.pricesCents`, i.e. the bumped values) until the next
  evening step recomputes from base and erases it. Saleable at next evening
  `sell_spot` (phase `E`) and by Night limit fills.
- Trigger at morning/afternoon/night tick: bump applied that same tick to
  `pricesCents` (from base), **no `PRICE_SPIKE_CLOSE` notice** (F-02); same-day
  evening sale sees it; next evening step erases it.
- The event itself lives 1 tick; the *price effect* lives until the next
  evening close. Duration semantics therefore differ between event record and
  price — undocumented in tool payloads.

## Fix pointers

F-02 (notice on every multiplier transition), F-06 (surface applied multiplier).
