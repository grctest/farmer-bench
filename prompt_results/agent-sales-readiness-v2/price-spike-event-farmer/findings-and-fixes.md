# Price-spike event farmer — findings and fixes



Ranked by severity; every finding cites a file/symbol with its live-caller chain and positive/negative regression scenarios.



### PS-01 — Medium — `spikeMultiplier` is persisted but never read after the event

`market-system.ts:275` writes `spikeMultiplier` onto `MarketState` (`markets.ts:57`), but repository search found no reader except its own construction and notice text (`:252,267,271,295`). After the event expires the next evening step recomputes prices from base/target, so the field is stale and cosmetic; an agent cannot query whether a spike is active from the market state alone.

**Fix:** Either remove the field or add an `activeEventIds`/`spikeActiveUntil` field consumed by `get_market_prices` and `buildObservation` so the agent can see the event window.

**Positive regression:** Observation during a spike reports an active `price_spike` and the multiplier used.

**Negative regression:** A stale `spikeMultiplier` remains after expiry with no event row; test must fail after fix.

### PS-02 — Low — Suspected missing event→market wiring is stale

The prompt suspects no wiring from the price-spike multiplier to a sale. Source shows `createEventSystem` is pushed by `createStandardSystems` when `options.events` is supplied (`systems.ts:170-172`) and the dispatcher/facade supply `catalog.events` (`runner/dispatcher.ts:404`, `facade.ts:286`); `createMarketSystem` reads active spikes at `:225-233` and writes bumped closes at `:262-279`.

**Fix:** Update the prompt's suspected-seam note to cite `market-system.ts#createMarketSystem:225-279` as the live wiring.

**Positive regression:** A rolled `price_spike` produces a higher close that a sale consumes.

**Negative regression:** A rolled spike never reaches a sale; test must fail after doc fix.

### PS-03 — Low — Spike bump overrides the daily close during the event window

`market-system.ts:262-276` rebuilds `pricesCents` from `basePrices` (which `stepMarketPrices` had just set to the stepped close at `markets.ts:531`) times `spikeMultiplier`, so the seeded mean-reverting deviation is replaced for the duration of the spike. The design intends an overlay on the unshocked close, so this is documented behavior but not surfaced to the agent.

**Fix:** Disclose in the `PRICE_SPIKE_CLOSE` notice that the close is event-overlaid and that the baseline returns after expiry.

**Positive regression:** A spike notice states the baseline close and the overlay multiplier.

**Negative regression:** An agent cannot distinguish the spike close from the baseline close; test must fail after fix.