# 05 — Market wiring

**Question:** does `createMarketSystem` carry the event-adjusted close onto the
live sale path?

**Result:** yes — the quote wiring is complete and observable — but the
realized payable is capped by the lot's booked value, so the spike's economic
edge is largely suppressed for ordinary harvested lots.

## What works

- **Event → market state.** `createMarketSystem`
  (`src/farmbench/engine/market-system.ts:453`) filters active `price_spike`
  events and writes `pricesCents`, `basePricesCents`, `spikeMultiplier`,
  `lastClose` and `closeHistory` into `state.market`.
- **Market state → quote.** `spotQuoteForLot`
  (`src/farmbench/engine/markets.ts:860`) calls `marketPrice(market, crop)`
  (`markets.ts:659`) which reads `state.market.pricesCents`. The quote also
  carries `marketPriceCentsPerUnit`, `gradeAdjustedMarketPriceCents` and
  `enablingTool: "sell_spot"`.
- **Quote → sale.** `sell_spot` (`markets-tool-sell-spot.ts:123`) reads
  `marketPrice(state.market, marketCropId)` for the sale price and calls
  `sellSpotLot` (`markets.ts:951`), which re-derives the authoritative quote
  through `spotQuoteForLot`. `runtime-probed`: during the spike,
  `get_spot_quote` returned `marketPriceCentsPerUnit: 605`, and the
  book-1000 lot's `sell_spot` receipt shows
  `priceCentsPerUnit: 605`, `effectivePriceCentsPerUnit: 605`,
  `grossRevenueCents: 60500` for 100 bu
  (`probes/probe-price-spike-loop.seed1.out`).
- **The elevator outlet is not book-capped.** `settle_elevator`
  (`src/farmbench/tools/registry/logistics.ts:1486`) computes
  `rawMarketQuoteCents = marketPrice(market, marketCrop)` and
  `destinationRealizedPriceCents(rawMarketQuoteCents, ...)` (logistics.ts:1673-1684),
  so an elevator ticket prices off the bumped close plus buyer basis/premium
  without the lot-book cap. That path requires a scheduled haul/delivery and
  grade/moisture gates, but it is the outlet that can realize the full spike.
- **Lifecycle notices.** `priceSpikeLifecycleNotices`
  (`market-system.ts:408`) publishes a stable `PRICE_SPIKE_START` and
  `PRICE_SPIKE_END` keyed by the event id; `runtime-probed` shows
  `PRICE_SPIKE_START` in the observation notices.
- **Readout.** `marketEventReadout` (`market-system.ts:361`) is wired into
  `get_input_market` and reported `active: true` with start/end day.

## What is broken or missing for an AI agent

1. **Book-value cap suppresses the price spike on the `sell_spot` path.**
   `settledLotPriceCents` (`src/farmbench/engine/market-sale-paths.ts:645`)
   computes, for a normal lot with a stored value:
   `payable = Math.min(settledValueCentsPerUnit, gradeAdjustedMarketPriceCents)`
   (`market-sale-paths.ts:878-883`).
   Harvested lots are booked at
   `crop.base_price.amount_cents * settledValueFactor - dockage`
   (`src/farmbench/engine/crop-completion-harvest.ts:1550-1554`; corn catalog
   `base_price.amount_cents = 460`). With the spike, the market quote is 605,
   but a real corn lot booked at 460 settles at **460**:
   `probes/probe-book-cap.out` returns
   `priceCentsPerUnit: 460, gradeAdjustedMarketPriceCents: 605, source: "lot-value"`.
   The same cap appears in the dispatcher probe for a book-500 lot:
   `get_spot_quote` returns `priceCentsPerUnit: 500` against a market price of
   605, and the receipt shows `effectivePriceCentsPerUnit: 500` with
   `grossRevenueCents: 50000` for 100 bu
   (`probes/probe-price-spike-loop.seed1.out`).
   In practice the pre-spike market close was 458 and the book was ~460, so the
   bump moves the payable from 458 to 460 (+2c/bu, +0.4%) instead of 605
   (+32%). The market signal is real; the settlement edge is mostly capped away.
2. **The multiplier is all-market.** Every `basePrices` entry is multiplied
   (`market-system.ts:519-530`), not just the grain the doc's example implies.
3. **No explicit "event-adjusted" flag on the quote.** `get_spot_quote` reports
   `marketPriceCentsPerUnit` and `priceCentsPerUnit` but no `bookCapped` or
   `eventAdjusted` flag, so the agent cannot see that the engine quote was
   capped below the market without comparing fields.
4. **Observation does not surface the market event.** The market block in
   `buildObservation` has `spikeMultiplier` but no active-event record or
   enabling tool (see [01-orientation.md](01-orientation.md)).

## Fix

- If the price spike is meant to lift realized proceeds, let the active market
  event raise the booked-value cap for commodity lots: pass the event
  multiplier into `settledLotPriceCents` (e.g. `eventPriceMultiplier`) and use
  `min(book × eventMultiplier, gradeAdjustedMarketPriceCents)` or, for grain
  lots, use `gradeAdjustedMarketPriceCents` directly as the settlement
  authority while keeping the book only as cost basis.
- Stem the multiplier to the affected crop classes (e.g. grain/commodity) if
  the intent is a grain price spike.
- Add `bookCapped` and `eventAdjusted` fields to `SpotLotQuote`
  (`markets.ts#spotQuoteForLot`) and the `sell_spot` receipt.
- Add the active market-event readout to the observation market block.

## Evidence

- `doc-verified`: `lat.md/events-markets.md#Markets and prices`,
  `lat.md/marketing-channels.md`.
- `source-verified`: `market-system.ts#createMarketSystem`,
  `markets.ts#spotQuoteForLot`, `markets.ts#marketPrice`,
  `markets.ts#sellSpotLot`, `market-sale-paths.ts#settledLotPriceCents`,
  `crop-completion-harvest.ts` (lot booking),
  `tools/registry/markets-tool-sell-spot.ts#sellSpotToolEntries`.
- `runtime-probed`: `probes/probe-price-spike-loop.seed1.out`,
  `probes/probe-book-cap.out`.
