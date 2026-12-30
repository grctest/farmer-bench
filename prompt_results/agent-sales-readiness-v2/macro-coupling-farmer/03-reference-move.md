# Stage 3 — Reference move from the actual evening close

## Operational question

Does `commodityReferenceMovePct` compute a seeded move from the actual evening
close?

## What the code does

`src/farmbench/engine/input-market.ts#commodityReferenceMovePct(marketPriceCents,
profileBaseCents)` returns `((marketPriceCents - profileBaseCents) /
profileBaseCents) * 100`, and returns `0` for non-finite/non-positive inputs
or non-positive base. Its live callers read the **corn** close and the
**corn** profile base:

- `src/farmbench/engine/input-market.ts#placeInputOrder` (line 763)
- `src/farmbench/tools/registry/markets.ts#marketsToolEntries` (`get_input_market`,
  line 2548)
- `src/farmbench/engine/machinery.ts#dieselQuoteCentsPerL` (line 1518)

The evening close is produced by `src/farmbench/engine/markets.ts#stepMarketPrices`
(called from `src/farmbench/engine/market-system.ts#createMarketSystem` on the
evening phase tick). It writes `market.pricesCents` and `market.lastClose`,
then later reads (`get_input_market`, `placeInputOrder`) use that close.

## Runtime-probed evidence (seed 1)

`probes/probe-macro-orientation.seed1.out` (day 2 morning, after day 1 evening):

- `pricesCents.corn = 462`
- `priceProfiles.corn.basePriceCents = 460`
- `lastClose = {yearIndex: 0, day: 1}`
- quote `commodityMovePct = 0.43` = `commodityReferenceMovePct(462, 460)`

`probes/probe-macro-quote-order.seed1.out` (day 6 after five day advances,
day-5 evening close):

- `pricesCents.corn = 475`, base `460` → expected move `3.26`
- `get_input_market` fertilizer quote `commodityMovePct = 3.26`
- `order_input` returns the same `commodityMovePct = 3.26`

`probes/probe-macro-season-series.seed1.ts` (pure seeded evening series,
`derived` evidence) steps all 365 evenings:

- range: `-15.43%` on day 230 (corn 389) to `+11.74%` on day 117 (corn 514)
- 309 days with `|move| >= 1%`, 103 days with `|move| >= 5%`
- day 60 `-6.09%`, day 365 `-0.65%`
- the series is deterministic from the seed and the same close the dispatcher
  uses (the day-5 value 3.26 matches the dispatcher probe exactly).

## What works

- The move is genuinely seeded and reads the real evening close; no caller
  input and no hard-coded calendar path.
- It is published on every quote and on the order response with two-decimal
  rounding, so the agent can verify it.
- `get_market_prices` returns `lastClose` beside the prices, so the agent can
  see which day the reference is struck on.
- `commodityReferenceMovePct` guards malformed input (`0` price, `0` base,
  non-finite) instead of producing `NaN`.

## What is broken or missing

1. **The reference baseline is the raw catalog base, not a calibrated
   baseline.** It reads `priceProfiles.corn.basePriceCents` (catalog value
   460) rather than `FSA_CALIBRATED_REFERENCE_CENTS.corn` (442). See
   [05-calibration.md](05-calibration.md). This is a design choice that is
   currently undocumented at the point of use.
2. **Only corn is a reference.** All four indices share the corn move. That
   matches the documentation ("Corn is the benchmark row crop"), but it means
   an agent cannot detect a feed/energy divergence and the "commodity"
   reference is not crop-specific.
3. **The reference price and base are not carried on the quote.** The quote
   shows the derived `commodityMovePct` but not the `corn` price/base it came
   from; an agent that reads only `get_input_market` has to take the move on
   trust or make a second call.

## How to fix

- Add a `commodityReference: {crop: 'corn', priceCents, basePriceCents,
  movePct}` field to `inputMarketQuote` (built from the same `marketRef`
  values already read by the handler) so the move is self-describing.
- If the calibrated reference is intended to anchor the pass-through, pass
  `FSA_CALIBRATED_REFERENCE_CENTS.corn` (or a dedicated calibrated input
  index baseline) instead of the catalog estimate; otherwise document the
  split in `lat.md/marketing-channels.md#Product quote`.

## Evidence

- `src/farmbench/engine/input-market.ts#commodityReferenceMovePct`
- `src/farmbench/engine/markets.ts#stepMarketPrices`
- `src/farmbench/engine/market-system.ts#createMarketSystem`
- `src/farmbench/tools/registry/markets.ts#marketsToolEntries`
- `src/farmbench/engine/machinery.ts#dieselQuoteCentsPerL`
- `probes/probe-macro-orientation.seed1.ts` / `.out`
- `probes/probe-macro-quote-order.seed1.ts` / `.out`
- `probes/probe-macro-season-series.seed1.ts` / `.out`
- `lat.md/events-markets.md` — Markets and prices

