# Stage 4 — Base prices

This stage asks whether `BASE_PRICES_CENTS` and `DEFAULT_PRICE_PROFILES` are hard-coded rather than sourced. The precise answer is nuanced: the literals are real and remain the default/fallback, but the live 365-day opening market **is** seeded from catalog `crop.base_price`, so base prices are not purely hard-coded in the shipped run. What is broken is traceability: the catalog's `economics` provenance never reaches tools, and seasonal peak days stay hard-coded.

## What works

- Catalog-driven seeding is live: `buildStartingState` computes `marketBasePrices` from `catalog.crops.crops` by mapping `crop.base_price.amount_cents` through `marketCrop` and dropping acre-priced/`corn_early` rows (`src/farmbench/engine/scenario.ts:331-339`), then passes it to `createMarketState` at `:425`. [[lat.md/catalog#Catalogs and run configuration#Catalog bundle]]
- The override is real, not cosmetic: `createMarketState` spreads `DEFAULT_PRICE_PROFILES` then replaces `basePriceCents` for each supplied crop and validates positive safe integers (`src/farmbench/engine/markets.ts:192-223`). Catalog corn is 460c, soybean 1150c and oats 400c versus code literals 500/1200/350 (`src/farmbench/catalog/data/crops/{corn,soybean,oats}.json`), so the live prices demonstrably come from catalog data.
- The price path is state-derived thereafter: `stepMarketPrices` reads `state.priceProfiles` and `seasonalMarketFactor(crop, day, state.priceProfiles)` each evening (`markets.ts:286-315`), and `marketPrice`/`counterpartySalePriceCents` read `state.pricesCents` (`markets.ts:325-327`; `market-system.ts:819-833`). [[lat.md/events-markets#Markets and risks#Markets and prices]]

## What is broken or missing for an AI agent

- **F-03 — hard-coded fallbacks are unlabelled.** `BASE_PRICES_CENTS` (`markets.ts:108-114`) and `DEFAULT_PRICE_PROFILES` (`:116-182`) are plain source literals. Every `state.market ?? createMarketState()` fallback (e.g. `tools/registry/observe.ts:743-752`, `tools/registry/advanced-systems.ts:135,288,512,742,884,1023,1207`, `validity/engine-exploits.ts:106,160`) silently uses those literals, and `seasonalMarketFactor` defaults `profiles` to `DEFAULT_PRICE_PROFILES` (`markets.ts:226-250`). There is no source id, confidence or unit attached to any of them.
- **Seasonal peak days are never sourced.** `preHarvestPeakDay`/`harvestPeakDay` (e.g. corn 150/225, wheat 85/130 at `markets.ts:117-141`) come only from the hard-coded profiles; catalog `base_price.basis` is `'spot_reference'` or `'feed_bid_reference'` but never influences the seasonal shape. An agent cannot explain a quote's day-to-day movement from catalog data.
- **F-04 — the catalog provenance is stranded.** Each crop ships `provenance.economics = {source:'estimate', confidence:'low'}` (schema at `catalog/schemas.ts:228-239`; data at `catalog/data/crops/corn.json`), but no tool or observation reads it, and `MarketState` has no provenance field (`markets.ts:19-26`). `get_market_prices` exposes only numeric state (`tools/registry/observe.ts:748-752`). The agent can see a price but not its source or confidence.
- A caller-supplied `basePricesCents` map is accepted by `createMarketState` without any check that its crops match catalog ids or that a source exists (`markets.ts:198-213`); the only production caller passes catalog-derived values, so this is a latent seam rather than a live exploit.

## How to fix

- Move `BASE_PRICES_CENTS`/`DEFAULT_PRICE_PROFILES` into a validated market catalog table carrying `{amount_cents, unit, source_id, confidence}` and have `createMarketState` take that table instead of a bare cents map; keep the constants only as a documented test fixture.
- Thread catalog `provenance.economics` into `MarketPriceProfile` and expose it in `get_market_prices` and `buildObservation` so the agent can see `source`/`confidence` before trusting a quote.
- Source `preHarvestPeakDay`/`harvestPeakDay` from catalog data (or mark them explicitly provisional in [[lat.md/catalog-domains#Catalog domains#Registers and realism data]]) and validate that caller-supplied base prices match catalog crop ids.

## Evidence

Source-verified: `engine/markets.ts:19-26,108-182,192-250,286-327`; `engine/scenario.ts:331-339,425`; `catalog/data/crops/{corn,soybean,oats,winter_wheat,barley}.json`; `catalog/schemas.ts:228-239`; `tools/registry/observe.ts:740-753`; `tools/registry/advanced-systems.ts:135,288,512,742,884,1023,1207`; committed `docs/reference/scripted-year-baseline.json`. Seed-1 probe aborted before a price read could be observed (F-12).
