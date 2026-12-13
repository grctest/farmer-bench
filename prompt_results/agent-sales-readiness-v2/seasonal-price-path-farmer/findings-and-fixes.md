# Findings and fixes - seasonal-price-path farmer

Ranked Critical / High / Medium / Low. All findings are source-verified against the current tree; no runtime probes were run. Line numbers are from this checkout.

Summary: Critical 0 / High 0 / Medium 2 (F01-1, NEW-01) / Low 3 (F01-3, F01-4, F01-5).
Resolved in current source and not re-reported: **F01-2** - `BASE_PRICES_CENTS` is now derived from `DEFAULT_PRICE_PROFILES` (`markets.ts:464-470`).

## F01-1

- **Severity: Medium**
- **Title: seasonal peaks, pulse shape and volatility are uncalibrated code literals**
- **Evidence class: source-verified**
- **Location:** `src/farmbench/engine/markets.ts#DEFAULT_PRICE_PROFILES` (343-455); `#COMMON_DAILY_VOLATILITY`/`#CROP_DAILY_VOLATILITY`/`#DAILY_MEAN_REVERSION` (482-484); `#PRE_HARVEST_PREMIUM`/`#HARVEST_DISCOUNT` (485-486); pulse widths 45/36 in `#seasonalMarketFactor` (566-567).
- **Why it matters:** the seasonal timing the persona trades on is a magic literal. Base prices are catalog-provenanced (`scenario.ts:638-665`) but the peak days, amplitudes, widths, volatility and mean reversion are not in `SOURCE_REGISTER` or `CALIBRATION_BANDS`, so a catalog edit cannot move the pulse and an agent cannot audit whether it is calibrated.
- **Exact fix:** move the peak days, amplitudes, widths, volatility and mean reversion into the crop/market catalog economics, read them in `createMarketState`, and add matching source-register and calibration-band rows. Keep the literals only as documented low-confidence fallbacks.
- **Positive regression:** a catalog override of `preHarvestPeakDay` moves the quoted close peak to the new day.
- **Negative regression:** with no catalog value the engine falls back to the literal and reports the low-confidence fallback provenance.

## NEW-01

- **Severity: Medium**
- **Title: settlement quote does not fail closed on a booked-unit mismatch**
- **Evidence class: source-verified**
- **Location:** `src/farmbench/engine/markets.ts#spotQuoteForLot` (852-935); `#marketPriceForLot` (662-669); `src/farmbench/engine/market-sale-paths.ts#bushelOnlyLotBlock` (283-304); `src/farmbench/tools/registry/markets-tool-sell-spot.ts` sale path.
- **Why it matters:** `marketPriceForLot` refuses a lot whose booked unit differs from the quote unit, but the money path does not: `spotQuoteForLot` only refuses ornamental/flower lots and otherwise settles `quantity x crop quote`. A root or weight lot whose booked unit differs from the quote basis can be priced as if the units agreed. Today potato (cwt) and sugar beet (t) settle correctly only because the catalog price happens to be in the same unit as the lot - the engine has no unit check to prove it.
- **Exact fix:** call `marketLotUnitMatches` (or `marketPriceForLot`) inside `spotQuoteForLot`/`settledLotPriceCents` and return a typed `UNIT_MISMATCH` refusal before any ledger post; convert root-weight lots only through their published factor.
- **Positive regression:** a potato lot booked in a unit other than its quote basis is refused with `UNIT_MISMATCH`, never settled per bushel.
- **Negative regression:** a corn lot booked in `bu` settles exactly as today.

## F01-3

- **Severity: Low**
- **Title: no observation field for the current seasonal factor or next peak**
- **Evidence class: source-verified**
- **Location:** `src/farmbench/tools/registry/observe.ts` `get_market_prices` (886-895) returns the raw `MarketState`.
- **Why it matters:** the agent must recompute `seasonalMarketFactor` and scan the profiles for the next pulse day - exactly the timing edge the persona relies on. Friction, not a correctness bug.
- **Exact fix:** add a derived read-only `seasonalContext` per crop: `{seasonalFactorToday, nextPeakDay, daysToNextPeak, phase: 'premium'|'discount'}` using `seasonalMarketFactor` and `circularDayDistance`.
- **Positive regression:** on corn day 150 the phase is `premium` and `daysToNextPeak` points at day 225.
- **Negative regression:** raw `MarketState` fields stay byte-identical.

## F01-4

- **Severity: Low**
- **Title: `marketPriceForLot` silently returns 0 on a unit mismatch**
- **Evidence class: source-verified**
- **Location:** `markets.ts#marketPriceForLot` (662-669) versus `#spotQuoteForLot` (852-935).
- **Why it matters:** two pre-sale readers fail differently for the same condition; a caller sees a bare `0` and cannot distinguish "no price" from "wrong unit".
- **Exact fix:** return a typed `{priceCents: 0, refusal: {code: 'UNIT_MISMATCH', expectedUnit, lotUnit}}` (or throw the same typed error as the settlement path) and update the sole caller (`flower-enterprise.ts`).
- **Positive regression:** quoting a bunch lot through `marketPriceForLot` reports `UNIT_MISMATCH` with the expected unit.
- **Negative regression:** a correctly-united corn lot returns its positive close unchanged.

## F01-5

- **Severity: Low**
- **Title: `marketPriceUnit` ignores catalog cwt/t units for root crops**
- **Evidence class: source-verified**
- **Location:** `markets.ts#marketPriceUnit` (324-336); `createMarketState` (490-530) copies base price but not unit; catalog `potato.json` (`cwt`), `sugar_beet.json` (`t`).
- **Why it matters:** the engine quotes potato per cwt and sugar beet per ton from the catalog, but the unit derivation says `bu` because the profile carries no unit. The fail-closed unit gate therefore disagrees with the actual quote basis, which is what lets NEW-01 stay latent.
- **Exact fix:** pass the catalog `base_price.unit` into `createMarketState` (store it on the profile) so `marketPriceUnit` returns the real quote unit.
- **Positive regression:** `marketPriceUnit('potato')` is `cwt` and a cwt lot passes the unit gate.
- **Negative regression:** corn stays `bu` and flower bunches stay `bunch`.
