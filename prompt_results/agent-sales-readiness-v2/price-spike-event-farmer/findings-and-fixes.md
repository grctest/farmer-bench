# Price-spike event farmer — findings and fixes

Ranked by severity; every finding cites a file/symbol with its live-caller chain and positive/negative regression scenarios. Status re-derived from current source.

### PS-01 — Medium — `spikeMultiplier` is persisted but never read after the event (STILL OPEN)

`market-system.ts:264-276` writes `spikeMultiplier` onto `MarketState` (`markets.ts:57`), but repository search finds no reader except its own construction and notice text (`:252,267,271,275,295`). After the event expires the next evening step recomputes prices from base/target, so the field is stale and cosmetic; an agent cannot query whether a spike is active from market state alone (active events appear only as generic alert messages, `observe-views.ts:2785-2791`).

**Fix:** `src/farmbench/engine/market-system.ts#createMarketSystem:264-276` — remove the stale field or add `activeEventIds`/`spikeActiveUntil` consumed by `get_market_prices` and `buildObservation` so the agent can see the event window and multiplier.

**Positive regression:** Observation during a spike reports an active `price_spike` and the multiplier used.

**Negative regression:** A stale `spikeMultiplier` remains after expiry with no event row; test must fail after the fix.

### PS-03 — Low — Spike bump overrides the daily close during the event window (STILL OPEN)

`market-system.ts:262-276` rebuilds `pricesCents` from `basePrices` (which `stepMarketPrices` had just set to the stepped close at `markets.ts:531`) times `spikeMultiplier`, replacing the seeded mean-reverting deviation for the duration of the spike. This matches the design intent (`lat.md/events-markets#Markets and prices`: "spikes applied to the unshocked close") but is not disclosed in the `PRICE_SPIKE_CLOSE` notice (`:292-297`).

**Fix:** `src/farmbench/engine/market-system.ts:292-297` — state in the `PRICE_SPIKE_CLOSE` notice that the close is event-overlaid and that the baseline returns after expiry, including the baseline close and multiplier.

**Positive regression:** A spike notice states the baseline close and overlay multiplier.

**Negative regression:** An agent cannot distinguish the spike close from the baseline close; test must fail after the fix.

## Resolved items (not open findings)

- **Event→market wiring is live** — `systems.ts#createStandardSystems:170-172` pushes `createEventSystem`; `market-system.ts#createMarketSystem:225-233` reads active spikes, `:264-276` writes bumped closes. The prompt's suspected seam is stale. [source-verified]
- **Meaningful ceiling** — `events-breadth.ts#EVENT_MAGNITUDE_CEILING=1.5` (`:70`), `eventMagnitude:66`. [source-verified]
- **Sale consumes the bumped close** — engine quotes used at sale (`markets-tool-sell-spot.ts:365-368`). [source-verified]
- **Caller-price rejection** — `markets-tool-sell-spot.ts:194`. [source-verified]
