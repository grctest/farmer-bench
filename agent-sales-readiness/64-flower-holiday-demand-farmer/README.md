# The flower-holiday-demand farmer — agentic readiness audit

This folder audits FarmBench under one narrow sales lens: **seeded seasonal price pulses create holiday flower demand spikes, but daily capacity and perishability decide realized proceeds and unsold inventory**. The persona reads the seeded evening-close path, identifies holiday pulses, cuts and bunches into those windows, sells up to daily capacity into the strongest close, then checks that unsold perishable bunches spoil or are written down. It also tries a forged caller close. Yield agronomy and livestock are out of scope. Every finding is re-derived from current source.

## Scope and method

- Design intent grounded directly in root `README.md` and the non-test docs `lat.md/events-markets.md#Markets and risks#Markets and prices` (7–11) and `#Market report rhythm` (37–41), `lat.md/marketing-channels.md#Marketing channels` (1–5) and `#Direct channels` (13–17), `lat.md/catalog-domains.md#Catalog domains#Products, markets, and finance` (19–23), `lat.md/validity.md#Validity#Exploits, metamorphic, and counterfactual` (27–33), plus `lat.md/validity-evidence.md`, `lat.md/agent-readiness.md` and `lat.md/community-welfare.md`. No test/cache/plan/deferred doc was read.
- Section-4 symbols traced to definitions and all callers: `seasonalMarketFactor`/`stepMarketPrices`/`marketPrice` (`engine/markets.ts:351-375,378-452,455-457`), `DEFAULT_PRICE_PROFILES`/`BASE_PRICES_CENTS`/`MARKET_BASE_PRICE_FALLBACK_PROVENANCE` (`:194-274,181-187,277-284`), `createMarketState`/`marketPriceProvenance` (`:294-334,340-348`), `createMarketSystem` (`engine/market-system.ts:191`), `directCapacityRemaining` (`engine/direct-channels.ts:47-58`), `gradedLotSaleGate`/`SHELF_LIFE_SPOILAGE_SHARE` (`engine/value-added-processing.ts:257-283,208`), `IGNORED_SALE_PRICE_ARGS` (`engine/markets.ts:105-117`), `settledLotPriceCents` (`engine/market-sale-paths.ts:123-208`) and `buildObservation` (`engine/observe.ts:2280`).
- **Runtime probe unavailable.** `command -v bun` is empty; `package.json` pins `bun@1.3.14`. The exact command `bun run farmbench run --driver scripted_farm_year --seed 1` (`README.md:44`) was not executed and no result was fabricated (F-09). No live model provider was invoked.
- Cross-tree keyword sweep: `holiday`, `florist`, `bunch`, `bouquet`, `sunflower_flowers`, `ornamental` occur **zero times** in `src/farmbench/**` and non-test `lat.md/**`. There is no flower price profile, no flower-specific pulse and no holiday calendar entry.

## Verdict

**Not ready (pre-implementation source).** The market engine is genuinely seeded, mean-reverting and nightly-driven: `stepMarketPrices` advances only on evening closes (`markets.ts:391`) with a common shock plus crop shock (`:397-444`), and `createMarketSystem` calls it every tick (`market-system.ts:227-233`). But `DEFAULT_PRICE_PROFILES` (`:194-274`) has grain/oilseed/produce/livestock rows and **no flower/ornamental profile**; `seasonalMarketFactor` throws `crop <id> has no market price profile` for one (`:363`). The only "pulses" are generic pre-harvest and harvest Gaussians (`:365-374`), not holiday demand days. Unsold flower lots have no dated shelf life to expire. Critical gaps F-01/F-02; High gaps F-03/F-04/F-05.

## Document index

| Stage | Document | One-line status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Price observation and market reads exist; no flower close, pulse days or lot is observable. |
| 2. Seeded daily path | [stage-2-seeded-daily-path.md](stage-2-seeded-daily-path.md) | `stepMarketPrices` is deterministic and mean-reverting on a fixed seed for profiled crops only. |
| 3. Holiday pulse | [stage-3-holiday-pulse.md](stage-3-holiday-pulse.md) | The seasonal factor is a generic harvest Gaussian; no flower-specific holiday pulse exists. |
| 4. Price profile state | [stage-4-price-profile-state.md](stage-4-price-profile-state.md) | `createMarketState` can load catalog prices, but no flower row exists and the fallback is a low-confidence literal. |
| 5. Daily capacity | [stage-5-daily-capacity.md](stage-5-daily-capacity.md) | Cap is enforced on the direct path in bushel-style units; no bunch capacity to bound a spike. |
| 6. Unsold perishability | [stage-6-unsold-perishability.md](stage-6-unsold-perishability.md) | Spoilage is real for processed batches; a flower bunch lot has no shelf life or expiry gate. |
| 7. Caller-price rejection | [stage-7-caller-price-rejection.md](stage-7-caller-price-rejection.md) | Engine quote is authoritative and caller aliases are registered; ordinary sales omit the ignored report. |
| 8. Settlement and evidence | [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md) | Price-to-cash is real for analogues; no flower holiday counterfactual is attested. |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked F-01…F-10 with exact file/symbol fixes and fix order. |

## Cross-cutting facts (source-verified)

- `seasonalMarketFactor(crop, day, profiles)` (`markets.ts:351-375`) throws for an unknown crop (`:361-364`), computes circular distances to `preHarvestPeakDay` and `harvestPeakDay` (`:365-369`), two Gaussian pulses with widths 45/36 (`:370-371`), and returns `1 + 0.04×prePulse - 0.10×harvestPulse` (`:289-290,372-374`). No holiday parameter exists.
- `stepMarketPrices` (`markets.ts:378-452`) returns unchanged state outside phase `'evening'` (`:391`), draws a common shock and a per-crop shock (`:397-435`), mean-reverts with `DAILY_MEAN_REVERSION = 0.12` (`:288,436-444`), and stamps `lastClose` (`:446-451`). `createMarketSystem` (`:191`) calls it at `market-system.ts:227-233` and applies a price-spike event overlay at `:218-269`.
- Profiles: `BASE_PRICES_CENTS` (`markets.ts:181-187`) has corn/soybean/wheat/oats/barley; `DEFAULT_PRICE_PROFILES` (`:194-274`) adds sorghum, sunflower (2,000¢, `:227-231`), canola, pumpkin, dry_bean, potato, sugar_beet, alfalfa, cattle and hog. No flower. `MARKET_BASE_PRICE_FALLBACK_PROVENANCE` (`:277-284`) is `source: 'code-literal'`, `confidence: 'low'`.
- `createMarketState(basePricesCents, provenance)` (`:294-334`) overlays catalog base prices onto the default profiles (`:301-316`) and falls back to the low-confidence provenance when none is supplied (`:323-327`); `marketPriceProvenance` (`:340-348`) reports it.
- Capacity: `directCapacityRemaining` (`direct-channels.ts:47-58`) is enforced with `CAPACITY_EXCEEDED` at `market-channels.ts:561-576`; capacities 4000/600/2500 are bushel-style (`markets.json:47,81,107`).
- Perishability: `SHELF_LIFE_SPOILAGE_SHARE = 0.6` (`value-added-processing.ts:208`); `advanceProcessingNight` (`:732-804`) finds expired batches and writes lots down; `gradedLotSaleGate` (`:257-283`) returns `EXPIRED_PRODUCT` for `gradedSpoiled`. Both require a `processed_*` batch with a line profile (`:38-135`).
- Caller prices: `IGNORED_SALE_PRICE_ARGS` (`markets.ts:105-117`) includes `underlyingPriceCents` and `markCents`; `settledLotPriceCents` (`market-sale-paths.ts:123-208`) makes the engine quote authoritative. `sell_direct` echoes `ignoredArgs` only for finished goods (`market-channels.ts:889`).
- Evidence: `docs/reference/scripted-year-baseline.json` records seed 1/2/3 profit −20,105,289 / −26,548,381 / −13,077,812¢ (all unprofitable) and 113 counterfactuals including `38-direct-channel-farmer` and `04-price-spike-event` analogues but no flower/holiday lens. Root `README.md:3` quotes different figures (F-09).
