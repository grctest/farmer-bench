# Findings and fixes — seasonal-price-path farmer

Ranked Critical / High / Medium / Low. Evidence classes: source-verified,
committed-artifact, runtime-probed, historical. No runtime probes were run.

---

## F01-1 — Seasonal peaks, pulse shape and volatility are uncalibrated code literals

- **Severity:** Medium
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/markets.ts#DEFAULT_PRICE_PROFILES`
  (`markets.ts:285-394`), `#COMMON_DAILY_VOLATILITY`/`#CROP_DAILY_VOLATILITY`/
  `#DAILY_MEAN_REVERSION` (`markets.ts:406-408`), `#PRE_HARVEST_PREMIUM`/
  `#HARVEST_DISCOUNT` (`markets.ts:409-410`), pulse widths (`markets.ts:490-493`).
- **Why it matters:** base prices are catalog-provenanced (`scenario.ts:638-665`)
  but the seasonal timing that the whole persona trades on is a magic literal.
  No source-register row or calibration band backs the 4%/10% amplitudes, the
  45/36-day widths, the peak days, or the volatility. An agent cannot audit
  whether the pulse is calibrated, and a catalog edit cannot move it.
- **Exact fix:** move `preHarvestPeakDay`, `harvestPeakDay`, the pulse
  amplitudes/widths and the daily volatility/mean-reversion into the crop
  catalog economics (or a dedicated market-catalog section), read them in
  `createMarketState`, and add rows to `SOURCE_REGISTER` /
  `CALIBRATION_BANDS`. Keep the literals only as documented low-confidence
  fallbacks.
- **Positive regression:** with a catalog override of `preHarvestPeakDay`, the
  quoted close at the new peak day exceeds the close at the old peak day.
- **Negative regression:** with the catalog value removed, the engine falls
  back to the literal and `marketPriceProvenance` reports the low-confidence
  fallback source rather than a catalog source.

---

## F01-2 — `BASE_PRICES_CENTS` fallback table is incomplete versus the profiles

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/markets.ts#BASE_PRICES_CENTS`
  (`markets.ts:232-238`) vs `#DEFAULT_PRICE_PROFILES` (`markets.ts:285-394`).
- **Why it matters:** the fallback map defines only corn/soybean/wheat/oats/
  barley, while the profiles define sorghum, sunflower, canola, pumpkin, hay,
  cattle, flowers, etc. A reader of `BASE_PRICES_CENTS` as "the base prices"
  gets a misleading, partial view; the two tables can drift independently.
- **Exact fix:** derive `BASE_PRICES_CENTS` from `DEFAULT_PRICE_PROFILES`
  (`Object.fromEntries(Object.entries(DEFAULT_PRICE_PROFILES).map(([k,v]) =>
  [k, v.basePriceCents]))`) so there is one authority, or delete it and point
  consumers at the profiles.
- **Positive regression:** every key in `DEFAULT_PRICE_PROFILES` has a matching
  `BASE_PRICES_CENTS` entry.
- **Negative regression:** adding a crop profile without a base-price entry no
  longer silently changes the fallback table (the derivation makes it automatic).

---

## F01-3 — No observation field for the current seasonal factor or next peak

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/tools/registry/observe.ts#get_market_prices`
  (`observe.ts:884-897`) returns raw `MarketState`.
- **Why it matters:** the agent must recompute `seasonalMarketFactor` and scan
  `priceProfiles` for the next pulse day itself. This is agent friction, not a
  correctness bug, but it is exactly the timing edge the persona relies on.
- **Exact fix:** add a derived, read-only `seasonalContext` to the
  `get_market_prices` payload: per crop `{ seasonalFactorToday, nextPeakDay,
  daysToNextPeak, phase: 'premium'|'discount' }`, computed from
  `seasonalMarketFactor` and `priceProfiles`.
- **Positive regression:** on day 150 the corn `seasonalContext.phase` is
  `premium` and `daysToNextPeak` points at day 225.
- **Negative regression:** the raw `MarketState` fields remain byte-identical
  when the derived block is disabled.

---

## F01-4 — `marketPriceForLot` silently returns 0 on unit mismatch

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/markets.ts#marketPriceForLot`
  (`markets.ts:586-593`) vs `#spotQuoteForLot` (`markets.ts:778-781`).
- **Why it matters:** two pre-sale quote readers fail differently for the same
  condition (booked unit ≠ quote unit). A caller of `marketPriceForLot` sees a
  bare `0` and cannot tell "no price" from "unit mismatch", while
  `spotQuoteForLot` throws a specific `NON_BUSHEL_LOT`-style code. That is
  inconsistent agent feedback.
- **Exact fix:** have `marketPriceForLot` return a typed result
  `{ priceCents: 0, refusal: { code: 'UNIT_MISMATCH', expectedUnit, lotUnit } }`
  or throw the same `ToolInputError` as `spotQuoteForLot`.
- **Positive regression:** quoting a `cut_flowers` bunch lot through
  `marketPriceForLot` reports `UNIT_MISMATCH` with the expected per-bunch unit.
- **Negative regression:** a correctly-united corn lot still returns its
  positive close unchanged.
