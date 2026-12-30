# Stage 4 — Price multiplier

**Question:** does `supplyShockPriceMultiplier` re-quote the affected input, and
does it apply only to inputs rather than output commodities?

## Source trace

`src/farmbench/engine/supply-shocks.ts#supplyShockPriceMultiplier` iterates
active records, calls `supplyShockAffectsProduct(record, category, productId)`
and multiplies matching `priceMultiplier`s, flooring the result at 1.

Live callers:

- `src/farmbench/engine/input-market.ts#placeInputOrder` computes
  `shockQuotedCents = round(base_price * priceMultiplier)` and then applies
  macro and supplier-standing terms; the resulting `unitPriceCents` is posted
  to the ledger.
- `src/farmbench/tools/registry/market-input-quote.ts#inputMarketQuote` exposes
  the same `priceMultiplier` and `unitPriceCents` on the read path, plus
  `shockIds`.
- `src/farmbench/engine/machinery.ts#dieselQuoteCentsPerL` applies the same
  multiplier to the fuel quote used by machinery/refuel reads.
- `src/farmbench/engine/market-rhythm.ts#supplyShockReadContext` surfaces the
  multiplier for a requested category/product through `get_supply_shocks`.

The output-commodity price path (`src/farmbench/engine/markets.ts#stepMarketPrices`,
`sellSpotLot`, `market-sale-paths.ts`) has no `supplyShocks` argument and does
not call `supplyShockPriceMultiplier`. `lat.md/events-markets.md#Supply shocks
and competitors` and `lat.md/marketing-channels.md#Product quote` state that
shocks shape input availability/price only; `supplyShockReadContext` explicitly
reports `salePriceEffect: "none"`.

## Runtime evidence

Seed 10, day 2 morning (`probes/probe-supply-shock-full-year.seed10.ts` and
`probes/probe-supply-shock-orientation.seed10.ts`):

- Active fuel shock `1.5×` → diesel quote `120 → 180` cents/L
  (`priceMultiplier: 1.5`, `shockIds: ["shock-fuel-rationing"]`).
- Fertilizer quotes unaffected at `55/60/55` (`priceMultiplier: 1`).
- The probe's direct read of engine market state showed corn at `461`
  cents/bu (`state.market.pricesCents.corn`) on the same day; the
  `get_supply_shocks` payload carried `context: "input-cost"` and
  `salePriceEffect: "none"`.
- Market price for diesel is not a separate commodity row (market returns
  `dieselMarket: null` in the probe); fuel is an input quote only.
- Day 30 morning after expiry (`expiresDay: 29`) in
  `probes/probe-supply-shock-full-year.seed10.ts`: `get_supply_shocks`
  returned `active: []` / `expired: [SS-0-shock-fuel-rationing]`; the diesel
  quote reset to `unitPriceCents: 120`, `priceMultiplier: 1`,
  `rationingPct: 100`, `available: 45400`.

Seed 13, day 2 morning
(`probes/probe-supply-shock-fertilizer.seed13.ts`):

- Active fertilizer shock `1.8×` → `fertilizer-n` `55 → 99` cents/lb,
  `fertilizer-p2o5` `60 → 108`, `fertilizer-k2o` `55 → 99`.
- Diesel on the same day had no supply-shock multiplier (`priceMultiplier: 1`)
  but a separate supplier price shock (1.25×) sent it `120 → 150`
  (see [06-input-market-wiring.md](06-input-market-wiring.md)).
- Corn output price was not part of any shock quote.

## Stacking and floor

`supplyShockPriceMultiplier` floors the product at 1, so a shock cannot reduce
an input price. `supplyShockRationingPct` independently takes the tightest cap;
the multiplier is not tied to the existence of a shortfall. Multiple active
records multiply, matching the doc claim in
`lat.md/events-markets.md#Supply shocks and competitors`.

## Verdict

**Pass.** The multiplier re-quotes affected inputs on both the read and order
paths, is floored at 1, and is absent from output-commodity sale pricing by
design.
