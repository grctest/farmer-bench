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

Re-verified: `DEFAULT_PRICE_PROFILES` (`markets.ts:285-394`) still carries literal peak days,
`COMMON_DAILY_VOLATILITY`/`CROP_DAILY_VOLATILITY`/`DAILY_MEAN_REVERSION`/`PRE_HARVEST_PREMIUM`/
`HARVEST_DISCOUNT` (`:406-410`) and the 45/36-day pulse widths (`:490-491`) (source-verified).

Fix assessment: **Needs improvement** - the negative regression depends on
`marketPriceProvenance` (`markets.ts:460-468`), which reports only base-price provenance; there is
no seasonal-parameter provenance yet, so the test must either extend the provenance record to the
seasonal fields or assert on `seasonalMarketFactor` directly.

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

Re-verified: `BASE_PRICES_CENTS` (`markets.ts:232-238`) is consumed only by `DEFAULT_PRICE_PROFILES`
itself (`:289`, `:294`, `:299`, `:304`, `:309`) and by the provenance citation (`:398`, `:403`)
(source-verified).

Fix assessment: **Needs improvement** - `DEFAULT_PRICE_PROFILES` already reads `BASE_PRICES_CENTS`
at module initialization, so deriving `BASE_PRICES_CENTS` from the profiles as written is a TDZ
cycle.
Improved fix: invert the dependency - inline the five base prices into the profiles (or a single
literal table) and then derive/export `BASE_PRICES_CENTS` from the profiles, or delete it because
it has no external consumer. Keep the original positive regression; the negative regression becomes
"adding a profile automatically appears in the fallback map with no initialization cycle".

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

Re-verified: `get_market_prices` (`observe.ts:884-897`) still returns raw `MarketState`;
`seasonalMarketFactor` (`markets.ts:471-495`) and the profiles are the only source for the current
factor and next peak (source-verified).

Fix assessment: **Valid as written** - the block is read-only and no other consumer reads the
payload shape. One caveat: define `daysToNextPeak` with the existing circular distance
(`circularDayDistance`, `markets.ts:1072-1076`) so it is correct across the year boundary.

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

Re-verified: `marketPriceForLot` (`markets.ts:586-593`) still returns bare `0` on
`lot.unit !== marketPriceUnit(...)`, while `spotQuoteForLot` (`:763-781`) throws `NON_BUSHEL_LOT` only
for ornamental lots; the sole caller of `marketPriceForLot` is `flower-enterprise.ts:334`
(source-verified).

Fix assessment: **Needs improvement** - changing the return type breaks the sole caller; update
`flower-enterprise.ts:331-337` in the same change and keep a numeric-compatible path for callers
that only need a price. The settlement-path gap is recorded as NEW-01.

---

## New findings (enhancement pass)

## NEW-01 - Settlement quote does not fail closed on a booked-unit mismatch

- **Severity:** Medium (unit confusion can misprice cash)
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/markets.ts#spotQuoteForLot` (`markets.ts:763-848`),
  `#marketPriceForLot` (`markets.ts:586-593`), `#bushelOnlyLotBlock`
  (`market-sale-paths.ts:283-304`), `src/farmbench/tools/registry/markets-tool-sell-spot.ts:266-270`.
- **Why it matters:** `marketPriceForLot` refuses a lot whose booked unit differs from the quote
  unit, but the path that actually settles cash does not: `spotQuoteForLot` only refuses
  ornamental/bunch lots, and `sell_spot` obtains its price from `counterpartySalePriceCents`
  without an `expectedUnit`. A non-flower lot booked in a weight unit (`cwt`/`t`/`kg`) for a crop
  quoted in `bu` - e.g. a root-crop lot, whose sale path is `sell_spot` - is priced per bushel and
  `sellSpotLot` settles quantity x that price. The fail-closed check exists but is not on the
  money path.
- **Fix:** call `marketPriceForLot`/`marketLotUnitMatches` inside `spotQuoteForLot` (or at the top
  of `settledLotPriceCents`) and return a typed `UNIT_MISMATCH` refusal before any ledger post;
  convert root-weight lots only at their published factor.
- **Regression scenarios:**
  - Positive: a potato lot booked in `cwt` gets `UNIT_MISMATCH` (or an explicit cwt->bu
    conversion), never a per-bushel settlement.
  - Negative: a corn lot booked in `bu` settles exactly as today.

## Enhancement pass summary

| ID | Original severity | Disposition |
| --- | --- | --- |
| F01-1 | Medium | Confirmed (fix: needs improvement) |
| F01-2 | Low | Confirmed (fix: needs improvement) |
| F01-3 | Low | Confirmed (fix: valid) |
| F01-4 | Low | Confirmed (fix: needs improvement) |
| NEW-01 | - | New (Medium) |

Counts: confirmed 4, corrected 0, invalidated 0, superseded 0, needs-runtime 0, new 1.
