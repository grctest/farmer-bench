# Stage 5 - Market wiring: does `createMarketSystem` carry the event-adjusted close onto the live sale path?

Design references: `lat.md/events-markets.md#Markets and prices`, `#Events`
and `lat.md/marketing-channels.md#Markets and settlement` (via
`lat.md/flowers.md`).

## The live chain

1. `src/farmbench/engine/systems.ts#createStandardSystems` pushes
   `createMarketSystem(options.grainHandling)` (line 196) into every standard
   run; `src/farmbench/engine/facade.ts#endPhase` and
   `src/farmbench/runner/dispatcher.ts#createSession` both assemble through it.
2. `src/farmbench/engine/market-system.ts#createMarketSystem` writes
   `state.market.pricesCents` (spiked) and `spikeMultiplier`.
3. `src/farmbench/engine/markets.ts#marketPrice` reads
   `state.pricesCents[marketCrop(crop)]`.
4. Sale handlers read that quote:
   - `src/farmbench/tools/registry/markets-tool-sell-spot.ts#sellSpotToolEntries`
     (`rawQuote = marketPrice(...)`, line 453),
   - `src/farmbench/tools/registry/market-channels.ts` (`sell_direct`, line 1153),
   - `src/farmbench/tools/registry/logistics.ts` (`settle_elevator`, base price
     at settlement),
   - `src/farmbench/engine/markets.ts#spotQuoteForLot` (line 864) for the
     observation and quote tools.
5. `src/farmbench/engine/markets.ts#sellSpotLot` posts cash through
   `postLedgerEntry`.

Dispatcher probe on seed 1, evening of day 2, spike armed over the close:
`get_market_prices` read `corn 610` and `sell_spot` for 100 bu settled at
`revenueCents 61000`; the same call on an unarmed run settled at `46200`.
The wiring is real, not notice-only.

## What works

- One price authority: the same `state.market.pricesCents` feeds observation,
  spot, direct, elevator and futures marks. There is no second sale quote.
- The overlay is applied on every phase from the persisted base price, so a
  sale in the morning/afternoon/evening after a spiked close reads it.
- `get_market_offers` and `get_market_prices` show the bumped spot to the agent
  before the sale.

## What is broken or missing for an AI agent

1. **`createMarketSystem` drops its options on the live path.**
   `src/farmbench/engine/systems.ts#createStandardSystems` calls
   `createMarketSystem(options.grainHandling)` with no
   `MarketSystemOptions`, so `supplyShocks`, `products` and
   `supplyShockFrequencyMultiplier` are undefined inside the tick. Supply
   shocks are advanced by a separate system when configured, but the in-market
   advance branch (`advanceSupplyShocks`) is dead in the standard assembly.
   This is adjacent to the spike lens but shows the same wiring pattern: an
   option-bearing constructor called without its options.
2. **Only `price_spike` is wired; the opposite event is cosmetic.**
   `market_crash` is rolled by `createEventSystem` from
   `src/farmbench/catalog/data/events/events.json` and has a magnitude band in
   `events-breadth.ts#EVENT_MAGNITUDES`, but no module applies a negative
   market effect - `createMarketSystem` filters `eventId === 'price_spike'`
   only. An agent cannot tell from the tools that a crash did nothing.
3. **The spike applies to every crop at once.** `createMarketSystem` maps the
   single multiplier over all `basePrices` entries. There is no crop scoping
   in the event, so a "price spike" is a uniform market-wide lift; the event's
   `affectedSystems: ['markets']` carries no product list. That is defensible
   but means the agent cannot reason about which of its lots is favoured.

## How to fix

- Pass the market options through: `createMarketSystem(options.grainHandling,
  {supplyShocks: options.supplyShocks, products: options.products,
  supplyShockFrequencyMultiplier: ...})` from
  `createStandardSystems` (or delete the unused branch and rely on the separate
  system, documenting that).
- Wire `market_crash` (and any other market-affecting event) through the same
  overlay, or stop rolling it as a market event.
- If uniform is intended, say so in `marketEventReadout` (e.g.
  `scope: 'all-crops'`); otherwise add a crop/product list to the event.
