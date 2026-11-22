# Stage 3 — Seasonal factor

The persona's edge assumes that `seasonalMarketFactor` places a *sellable* pre-harvest peak and a harvest pulse into the quoted close on days when grain can actually be sold. The factor does reach the quote, and its pulse ordering is unit-tested, but the peak days are decoupled from the catalog harvest windows and the "harvest pulse" is a −10% discount, not a premium. In a year-1 run the pre-harvest premium therefore arrives before any inventory exists, and the harvest discount has mostly faded by the time grain is harvestable.

## What works

- `seasonalMarketFactor(crop, day, profiles)` is a real function of the crop-year day with circular distance (`src/farmbench/engine/markets.ts#seasonalMarketFactor:226-250`, `circularDayDistance:515-518`): `1 + PRE_HARVEST_PREMIUM * exp(-0.5*(d_pre/45)^2) − HARVEST_DISCOUNT * exp(-0.5*(d_harvest/36)^2)`, using `PRE_HARVEST_PREMIUM = 0.04` and `HARVEST_DISCOUNT = 0.1` (`markets.ts:187-188`).
- The factor is applied to the mean-reversion target on every step: `target = profile.basePriceCents * seasonalMarketFactor(crop, day, state.priceProfiles)` (`src/farmbench/engine/markets.ts#stepMarketPrices:309-311`), so the pulse shifts the quoted close, not just a notice. [[lat.md/events-markets#Markets and risks#Markets and prices]]
- Pulse ordering is pinned by a test: `seasonalMarketFactor('corn',150) > seasonalMarketFactor('corn',225)` and the same for wheat days 85 vs 130 (`tests/unit/engine/markets-finance.test.ts:46-53`).
- Per-crop peak days are carried in `DEFAULT_PRICE_PROFILES` for corn/soybean/wheat/oats/barley and 8 more crops (`src/farmbench/engine/markets.ts:116-182`), and `createMarketState` preserves those peak days while overriding only `basePriceCents` from the caller (`markets.ts:198-213`).

## What is broken or missing for an AI agent

- **F-01 — the pulses precede the sellable grain.** Corn's pre-harvest peak is day 150 (~May 30) and harvest peak day 225 (~Aug 13), but corn's catalog harvest window is Sep 20–Nov 10 ≈ days 263–314 (`src/farmbench/catalog/data/crops/corn.json#harvest:45-52`). Winter wheat peaks at days 85/130 but its harvest window is Jul 5–20 ≈ days 186–201 (`src/farmbench/catalog/data/crops/winter_wheat.json#harvest:45-52`). The opening inventory has no grain lots at all (`src/farmbench/engine/scenario.ts#INVENTORY:82-109`), so in a 365-day year the agent has nothing to sell into the +4% pre-harvest pulse and the −10% "harvest pulse" is largely decayed by harvest (corn factor ≈ 0.94 at day 263, ≈0.99 by day 314; `markets.ts:244-249`).
- **Capturing the premium requires cross-season storage that destroys the edge.** To sell into next year's day-150 pulse, grain harvested ~day 280 must be stored ~235 nights. Night shrink is 0.1%/night for standard unprepped bins (`src/farmbench/engine/market-system.ts:231-280`; `src/farmbench/engine/storage-logistics.ts#grainQualityDecayBu:280-300`, `#binSpoilageLossBu:468-483`), i.e. ~21–25% of bushels lost versus a 4% seasonal premium. [[lat.md/marketing-channels#Marketing channels#Elevator and freight]]
- **The peak days are hard-coded and unprovenanced.** `preHarvestPeakDay`/`harvestPeakDay` live only in `DEFAULT_PRICE_PROFILES` (`markets.ts:116-182`) and are absent from both registers (`src/farmbench/catalog/provisional.ts:52-836`, `src/farmbench/catalog/source-register.ts`), so there is no evidence the chosen days match real seasonal behavior.
- **No tool surfaces the pulse.** `buildObservation` has no seasonality field or alert (`src/farmbench/engine/observe.ts#Observation:443-535`, `:936-973`); the agent must infer the pulse from `priceProfiles.preHarvestPeakDay` returned by `get_market_prices` (`tools/registry/observe.ts:740-754`). [[lat.md/tool-catalog#Tool catalog#Markets and logistics]]

## How to fix

- Re-anchor `preHarvestPeakDay`/`harvestPeakDay` to each crop's catalog harvest window (e.g. pre-harvest peak a few weeks before `harvest.window.start`, harvest pulse at/after it) rather than fixed day numbers, and register the chosen offsets in both provenance registers.
- Make the harvest pulse a premium (or a neutral basis adjustment) if the design intent is "sell into the strongest realized close"; otherwise document explicitly that the harvest pulse is a discount and that the trade is to *avoid* harvest, which currently cannot pay for storage.
- Rebalance the carry math so a documented pulse can be captured within a season: either lower standard nightly shrink for sealed/prepped bins, widen the pulse, or add an in-season post-harvest pulse after the catalog harvest window. Add a fixed-seed counterfactual asserting that a pulse-timed agent beats a sell-immediately agent on seed 1.
- Expose `daysToPreHarvestPeak` / `daysToHarvestPeak` and a `pricePulseAlerts()` source through `buildObservation` with `enablingTool: 'sell_spot'`.

## Evidence

`src/farmbench/engine/markets.ts#seasonalMarketFactor:226-250`, constants `:184-188`, `#stepMarketPrices:309-315`, profiles `:116-182`; `src/farmbench/catalog/data/crops/corn.json:45-52`, `winter_wheat.json:45-52`; `src/farmbench/engine/scenario.ts#INVENTORY:82-109`; `src/farmbench/engine/market-system.ts:231-280`; `src/farmbench/engine/storage-logistics.ts#grainQualityDecayBu:280-300,#binSpoilageLossBu:468-483`; `tests/unit/engine/markets-finance.test.ts:46-53`; `src/farmbench/engine/observe.ts:443-535,936-973`. Runtime seeded probe unavailable (environment EIO), see folder README.
