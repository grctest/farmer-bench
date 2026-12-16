# Stage 4 — Close update

**Question:** does `stepMarketPrices` apply the event bump to a new, persistent
evening close?

## What the source shows

- `src/farmbench/engine/markets.ts#stepMarketPrices` computes the unshocked close
  from the mean-reverting deviation and writes `pricesCents`, `basePricesCents`
  and `lastClose`. The comment is explicit: event bumps are an overlay on the
  unshocked close, read from `basePricesCents`, so a spike never compounds into
  the reverting deviation.
- `createMarketSystem` computes `spikeMultiplier` and writes
  `pricesCents = round(base * spikeMultiplier)` for every crop while the event is
  active, leaving `basePricesCents` unshocked. It records history with
  `recordMarketClose` when a new close exists, so the bumped prices are what
  later readers and `closeHistory` see.
- Because the overlay is recomputed from the base each phase, the spike does not
  drift upward when the tick runs four times a day, and it disappears at expiry.

## Verdict

**Works.** The overlay is persistent for the event window and non-compounding.
No gap.

## Evidence

Source-verified: `engine/markets.ts#stepMarketPrices`,
`engine/market-system.ts#createMarketSystem`, `engine/markets.ts#recordMarketClose`.
