# Stage 4 — Close update

The spike must write a new, persistent evening close that later sales read.

## What works

- The bump is applied to `state.market.pricesCents` on **every phase**, not only when a fresh close is produced: `marketAfterEvent` multiplies `basePricesCents` by `spikeMultiplier` whenever a spike is active (`market-system.ts:187-201`); `newClose` now gates only the `PRICE_SPIKE_CLOSE` notice (`:206-224`). v1's "bump only on evening rolls" finding is therefore fixed at the price level, and the unit test asserts the bump in all four phases (`tests/unit/engine/p0-markets-core-integrity.test.ts:357-369`).
- `[src/farmbench/engine/markets.ts#stepMarketPrices]` (`markets.ts:400-437`) uses `basePricesCents` as the unshocked prior, so a spike does not compound into the mean-reverting deviation; the comment at `:397-399` records this design. `[[lat.md/events-markets#Markets and prices]]`

## What is broken or missing for an AI agent

- A catalog spike lasts `duration_ticks:1` (`events.json:36`), so the overlay is active for one tick; after expiry, `market-system.ts:189-201` returns `steppedMarket.pricesCents` (which still holds the bumped numbers) until the next evening close recomputes from `basePricesCents`. The effective capture window is therefore the remainder of that day, not a durable new close.
- If a spike rolls on a non-evening phase, the `PRICE_SPIKE_CLOSE` notice is suppressed (`market-system.ts:206`) even though prices are bumped — an observable price with no explanation.

## How to fix

- Publish the bump window explicitly (e.g. `bumpActiveThroughTick`) and emit the notice whenever a spike is active, not only on a fresh evening close; consider a multi-tick duration so the bumped close persists across one full selling window.

## Evidence

- `market-system.ts:150-224`; `markets.ts:377,397-437`; `events.json:31-39`; `tests/unit/engine/p0-markets-core-integrity.test.ts:337-382`.
- Probe unrun (EIO); phase-independence verified by committed unit test.
