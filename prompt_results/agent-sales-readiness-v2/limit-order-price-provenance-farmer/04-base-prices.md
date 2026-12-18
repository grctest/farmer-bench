# Stage 4 — Base prices (`BASE_PRICES_CENTS`, `DEFAULT_PRICE_PROFILES`)

Question: do `BASE_PRICES_CENTS` and `DEFAULT_PRICE_PROFILES` come from catalog
provenance or hard-coded literals? (named suspect seam)

Design references: [[events-markets#Markets and prices]],
[[catalog-domains#Products, markets, and finance]],
[[catalog#Catalog bundle]].

## What the code does

- Both tables are code literals in `src/farmbench/engine/markets.ts`:
  `DEFAULT_PRICE_PROFILES` (lines 339–449) and `BASE_PRICES_CENTS`
  (lines 458–464, derived from the profiles). Corn is 500c, soybeans 1200c in
  the literal table.
- A live run does **not** use those base prices: `buildStartingState`
  (`src/farmbench/engine/scenario.ts`, lines 643–670) builds
  `marketBasePrices` from each catalog crop's `base_price.amount_cents` and a
  per-crop provenance record `catalog:<crop>#provenance.economics`, then
  constructs `market: createMarketState(marketBasePrices, marketBasePriceProvenance)`
  at line 781. `createMarketState` (`markets.ts`, lines 484–524) merges the
  profiles, overrides `basePriceCents` with the catalog value, and fills
  `priceProvenance`.
- The base price then flows through `stepMarketPrices` →
  `marketPrice` → `spotQuoteForLot`/`sellSpotLot`, and is surfaced by
  `get_market_prices` (whole `MarketState`) and the sales observation
  (`priceSourceId`, `observe-views.ts`, line 1353).
- Probe P6 (`createRun({seed:'1'})`): live corn quote **460c**, provenance
  `catalog:corn#provenance.economics`, confidence **low**.

So the literal `BASE_PRICES_CENTS` values are a fallback, not the live
authority in a normal run; the base price itself comes from the catalog file.

## What is broken or missing for an AI agent

1. **The catalog value is not a sourced number (High, F03).** Every one of the
   16 priced crop files carries `provenance.economics = {source: 'estimate',
   confidence: 'low'}` (e.g. `src/farmbench/catalog/data/crops/corn.json`,
   `base_price: {amount_cents: 460, unit: 'bu'}`), and no
   `PROVISIONAL_REGISTER`/`SOURCE_REGISTER` row exists for any crop base
   price (stage 5). The provenance id points at a tag, not a source.
2. **`BASE_PRICES_CENTS` has no production caller (Medium, F11).** A repo-wide
   search finds it only in `markets.ts` (its own definition and provenance
   record) and in tests (`tests/unit/engine/enh-slice-07b.test.ts`,
   lines 76–87; `tests/unit/engine/p0-markets-core-integrity.test.ts`,
   line 120). It is not exported from any public facet or in
   `api-manifest.json`. The engine reads `DEFAULT_PRICE_PROFILES` directly
   (`createMarketState`, the `marketPriceUnit`/`seasonalMarketFactor`
   defaults, `marketing-plan.ts`). It is a published-by-doc constant with no
   consumer.
3. **The seasonal shape is entirely literal (Medium, F11).** Even in a live
   run only `basePriceCents` is overridden; `preHarvestPeakDay`/
   `harvestPeakDay` always come from `DEFAULT_PRICE_PROFILES` (or the 150/225
   synthesized default at `markets.ts`, lines 498–505), and
   `seasonalMarketFactor` (lines 541–565) prices the pre-harvest 4% premium
   and 10% harvest discount from them. No register row or provenance record
   covers the peak days.
4. **Unit provenance is derived from the literal profiles (Low, F13).**
   `marketPriceUnit` (`markets.ts`, lines 320–332) reads
   `profiles[key]?.unit` first. For potato the catalog price is per `cwt`,
   alfalfa and sugar beet per `t`, dry bean and pumpkin per `lb`, but the
   default profiles have no `unit`, so the engine reports `bu`. Consumers
   include `marketPriceForLot` (used by flower enterprise),
   `counterpartySalePriceCents` (`market-system.ts`, line 1454) and the
   channel/bid/advice unit readouts (`market-channels.ts` line 1150,
   `market-rhythm.ts` line 116, `info-economy.ts` line 1332). `marketLotUnitMatches`
   (lines 666–671) has no caller at all.
5. **Latent replay fallback prices closes from literals (Low, F17).**
   `marketing-plan.ts#marketClosesForDay` (lines 58–81) reconstructs closes by
   stepping `createMarketState()` defaults; it is reached by
   `realizedMarketPriceCents` only when `allowReplayFallback` is true, and no
   live caller passes it, but if enabled it would price from 500c corn rather
   than the catalog's 460c.

## How to fix

- Give each crop base price a register-backed constant (stage 5, F03) and
  carry its id in `provenance.economics`, or reject a crop whose economics
  provenance is not register-bound at `buildCatalogBundle`.
- Delete or consume `BASE_PRICES_CENTS`; if kept, derive
  `DEFAULT_PRICE_PROFILES` from it rather than duplicating the numbers, and
  move the seasonal peak days into the crop catalog with their own provenance.
- Stamp the quote unit into the market profile from `crop.base_price.unit` in
  `buildStartingState`/`createMarketState`, so `marketPriceUnit` agrees with the
  catalog unit for `cwt`/`t`/`lb` crops.
- Make `marketClosesForDay` accept the run's base prices (or delete the
  fallback).
