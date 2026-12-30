# 4. Price profile state

**Question:** does `createMarketState` carry base price and volatility from catalog provenance, or from hard-coded constants?

## Verdict

**Partial.** Base prices are catalog-driven with per-crop provenance in a real run (this is the part the prompt says was already fixed). Volatility, mean reversion, pulse amplitudes and peak days are hard-coded code literals with no catalog, calibration or source-register row. `src/farmbench/catalog/markets.ts` is not a price domain at all: it owns sale channels and processors.

## Base price: catalog-backed (works)

- `src/farmbench/engine/scenario.ts:637` builds `marketBasePrices` from `catalog.crops.crops[*].base_price.amount_cents` (skipping null, per-acre, and `corn_early`).
- `scenario.ts:646` builds `marketBasePriceProvenance` with `sourceId: catalog:<crop>#provenance.economics`, `sourceLabel: 'Catalog crop economics'`, `confidence: crop.provenance.economics.confidence`, and a citation to `catalog/data/crops/<crop>.json#provenance.economics`.
- `scenario.ts:775` calls `createMarketState(marketBasePrices, marketBasePriceProvenance)`.

Verified at `--seed 1`: corn opening quote 460c, `priceProvenance.corn.sourceId = "catalog:corn#provenance.economics"`, `confidence: "low"`, `citation: "catalog/data/crops/corn.json#provenance.economics"`.

`createMarketState` (`markets.ts:498`) starts from `DEFAULT_PRICE_PROFILES` and overrides `basePriceCents` for supplied crops; `MARKET_BASE_PRICE_FALLBACK_PROVENANCE` is applied per crop only when the caller supplies no provenance.

## Volatility and seasonal timing: code literals (suspect seam confirmed)

`src/farmbench/engine/markets.ts:490-494`:

```ts
const COMMON_DAILY_VOLATILITY = 0.006;
const CROP_DAILY_VOLATILITY = 0.012;
const DAILY_MEAN_REVERSION = 0.12;
const PRE_HARVEST_PREMIUM = 0.04;
const HARVEST_DISCOUNT = 0.1;
```

These are module-private `const`s. A search across `src/farmbench/catalog` and `scripts` finds no volatility or seasonal-pulse record; `REQUIRED_SOURCE_CONSTANT_IDS` and `NON_REQUIRED_SOURCE_CONSTANTS` in `src/farmbench/catalog/source-register.ts` contain neither the volatility bands nor the peak days. `DEFAULT_PRICE_PROFILES` assigns `preHarvestPeakDay`/`harvestPeakDay` per crop as literals (`markets.ts:351-470`), and even the fallback `basePriceCents` values in that table are identical to `BASE_PRICES_CENTS`.

The named suspect seam is real. The base-price half of the 01-prompt seam is fixed; the volatility/peak-day half is not.

## `src/farmbench/catalog/markets.ts` is channels, not prices

- `loadMarketCatalog` (`catalog/markets.ts:13`) validates `data/markets/markets.json`, whose shape is `{ schema_version, processors, channels }` — no price or volatility field.
- It is live (bundle assembly at `catalog/loader.ts:281`), and consumers use `catalog.markets.channels` in `observe.ts:1852`, `logistics.ts:263/416/520/1134`, `market-channels.ts:549`, `storage.ts:3372`, and `community.ts:139/659`.
- So it is not dead data, but it does not own commodity prices or volatility and cannot be the provenance source the docs imply.

## `BASE_PRICES_CENTS` has no runtime caller

`markets.ts:472` derives `BASE_PRICES_CENTS` from `DEFAULT_PRICE_PROFILES`. An `rg` scan across `src/farmbench` finds the declaration, the provenance citation string, and the API manifest export only; no engine path reads it (`createMarketState` reads `DEFAULT_PRICE_PROFILES` directly). `lat.md/events-markets.md#Markets and prices` names it as the no-catalog fallback, so the published authority is a dead alias (finding F4).

## Catalog quote unit is not carried into the profile

`createMarketState` merges only `basePriceCents` into the profile; it ignores `crop.base_price.unit`. `marketPriceUnit` (`markets.ts:329`) falls back to `MARKET_PRICE_UNITS` (`sunflower`, `cut_flowers`, `sunflower_flowers`) and then `'bu'`. The `--seed 1` probe shows:

| crop | catalog unit | `marketPriceUnit` after `createMarketState` |
|---|---|---|
| pumpkin | lb | bu |
| dry_bean | lb | bu |
| potato | cwt | bu |
| sugar_beet | t | bu |
| alfalfa | t | bu |
| sunflower | lb | lb |
| cut_flowers | bunch | bunch |

`marketPriceForLot` fails closed to 0 on a unit mismatch, so any future value-unit seller that routes through it would read 0; today it only guards flower lots. Finding F5.

## Evidence class

`runtime-probed` (seed 1 orientation probe, `probes/probe-market-path.ts`) + `source-verified` (`scenario.ts`, `markets.ts`, `catalog/markets.ts`, `source-register.ts`).
