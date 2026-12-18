# Stage 4 — Price profile state: catalog provenance or hard-coded constants?

## What the docs promise

`lat.md/catalog-domains.md#Products, markets, and finance`: market pricing is
catalog-driven for published numbers, while the engine owns live pricing and
settlement formulas. `lat.md/events-markets.md#Markets and prices`: base prices
and seasonal profiles come from `DEFAULT_PRICE_PROFILES`/`BASE_PRICES_CENTS`,
with catalog provenance reported through `priceProvenance` when supplied.

The prompt names the suspect seam explicitly: volatility bands
(`COMMON_DAILY_VOLATILITY`/`CROP_DAILY_VOLATILITY`) are code-literal constants
with no provenance register, while base prices load from the crop catalog with
`MARKET_BASE_PRICE_FALLBACK_PROVENANCE` only as fallback.

## What the code does

Base prices (catalog-backed in live runs):

- `src/farmbench/engine/scenario.ts` builds `marketBasePrices` and
  `marketBasePriceProvenance` from `catalog.crops.crops[].base_price` and
  `provenance.economics`, skipping `null`, `acre`-unit and `corn_early` rows,
  then calls `createMarketState(marketBasePrices, marketBasePriceProvenance)`
  at line 781.
- `src/farmbench/engine/markets.ts#createMarketState` copies
  `DEFAULT_PRICE_PROFILES`, overrides each supplied crop's `basePriceCents`,
  and stamps `priceProvenance` with the catalog row or
  `MARKET_BASE_PRICE_FALLBACK_PROVENANCE`.

Not catalog-backed:

- `COMMON_DAILY_VOLATILITY = 0.006`, `CROP_DAILY_VOLATILITY = 0.012`,
  `DAILY_MEAN_REVERSION = 0.12`, `PRE_HARVEST_PREMIUM = 0.04`,
  `HARVEST_DISCOUNT = 0.1` and the gaussian widths are private literals
  (`markets.ts:476-480`) with no export, register row, calibration band or tool
  readout.
- Peak days are code literals; an unknown crop gets 150/225 hard-coded
  (`createMarketState` lines 498-505).
- The catalog base-price **unit** is dropped: only `amount_cents` is passed.

`src/farmbench/catalog/markets.ts#loadMarketCatalog` is a real catalog domain,
but it owns only channel/processor definitions (`MarketCatalogSchema` has
`channels` and optional `processors`, no price or volatility fields). It is
wired into sale routing; it is not a price authority.

## Probe result (`--seed 1`)

`probes/probe-market-path.ts`, after
`createMarketState({pumpkin: 4, dry_bean: 35, potato: 1200, sugar_beet: 4800,
alfalfa: 15000, sunflower: 25, cut_flowers: 650})`:

```
quoteUnitsAfterCreateMarketState:
  pumpkin "bu"    (catalog: lb)
  dry_bean "bu"   (catalog: lb)
  potato "bu"     (catalog: cwt)
  sugar_beet "bu" (catalog: t)
  alfalfa "bu"    (catalog: t)
  sunflower "lb"  (catalog: lb, via MARKET_PRICE_UNITS)
  cut_flowers "bunch"
```

All 17 catalog base prices are tagged `estimate`/`low` confidence in
`provenance.economics`.

## What works

- Live `createRun` gets catalog base prices and per-crop provenance; the
  `sales` observation slice republishes the source id per lot
  (`observe-views.ts#buildSalesObservationSlices`).
- The fallback provenance is explicit and named.

## What is broken / missing

1. **Volatility calibration is unprovenanced** (the named suspect). The path's
   amplitude is entirely set by private literals; no register row, no band, no
   readout. Probe F3 evidence: measured σ 2.897% equals the AR(1) stationary
   value implied by those literals, so they are load-bearing, not decorative.
2. **Quote unit provenance is lost** for five crops (probe above). Consumers of
   `markets.ts#marketPriceUnit` (`market-rhythm.ts`, `info-economy.ts`,
   `marketPriceForLot`) can report or resolve a unit that contradicts the
   catalog. `marketPriceForLot` returns 0 on a mismatch.
3. **`BASE_PRICES_CENTS` has no live consumer.** `createMarketState` spreads
   `DEFAULT_PRICE_PROFILES`, not `BASE_PRICES_CENTS`; the constant is only
   referenced by its own provenance citation.
4. **Peak days are hard-coded** and shared across crops that have very different
   calendars.

## Fix

- Export `MARKET_DAILY_VOLATILITY` / `MARKET_DAILY_MEAN_REVERSION` /
  seasonal amplitudes and widths; add provisional-register rows plus
  `CALIBRATION_BANDS` entries; surface them on `get_market_prices`.
- Change `createMarketState` to accept `{amountCents, unit}` (or a profile
  override map) and thread `crop.base_price.unit` from `scenario.ts`; add the
  five crops to `MARKET_PRICE_UNITS` only as a stop-gap.
- Delete `BASE_PRICES_CENTS` or derive `createMarketState` from it.
