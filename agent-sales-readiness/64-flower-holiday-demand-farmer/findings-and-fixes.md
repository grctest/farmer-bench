# Findings and fixes — flower-holiday-demand farmer

Re-derived from current source. Every finding cites a file/symbol pair with its live-caller chain or a fixed-seed probe explicitly marked unobserved (`bun` absent). Severities: Critical / High / Medium / Low / Info.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | **Critical** | No flower price profile or market row; `seasonalMarketFactor` throws and `marketPrice` returns 0. | 1, 2, 3, 8 |
| F-02 | **Critical** | No flower-specific holiday pulse; only generic pre-harvest/harvest Gaussians exist. | 3 |
| F-03 | High | Fallback base prices/provenance are hard-coded low-confidence literals with no flower row. | 4 |
| F-04 | High | Capacity is bushel-style and whole-lot rejection; no bunch cap to bound a spike. | 5 |
| F-05 | High | Unsold flower lots have no dated shelf life, so they never spoil or write down. | 6, 8 |
| F-06 | Medium | No price-path observation tool exposes the evening close or pulse days. | 1, 2 |
| F-07 | Medium | Caller prices are ignored but not reported on ordinary sale paths. | 7 |
| F-08 | Medium | Market report rhythm is a notice stream, not a priced flower pulse. | 1, 3 |
| F-09 | Info | Runtime probe unavailable (`bun` absent); no result fabricated. | 1–8 |
| F-10 | Medium | Root README profit prose drifts from the committed artifact. | 8 |
| F-11 | Low | Price-spike event overlay is a single market-wide multiplier, not flower-specific. | 2, 3 |

## F-01 — Critical — no flower price profile

- **Evidence:** `DEFAULT_PRICE_PROFILES` (`engine/markets.ts:194-274`) has corn/soybean/wheat/oats/barley/sorghum/sunflower (2,000¢/bu at `:227-231`)/canola/pumpkin/dry_bean/potato/sugar_beet/alfalfa/cattle/hog; no flower. `BASE_PRICES_CENTS` (`:181-187`) has five grain rows. `seasonalMarketFactor` throws at `:361-364`; `marketPrice` returns 0 for a missing key (`:455-457`); `makeCrop` leaves the id unchanged (`:535-539`). Keyword sweep finds no `flower|florist|bunch|ornamental` id in source or catalog.
- **Effect:** a flower crop has no close, no seasonality and no sale quote; the entire holiday-demand path is unreachable.
- **Fix:** add a `sunflower_flowers` catalog crop and a `DEFAULT_PRICE_PROFILES` row with a bunch base price and sourced provenance, so `createMarketState` (`:294-334`) and `stepMarketPrices` (`:378-452`) include it. **Nearest owners:** `DEFAULT_PRICE_PROFILES` and `BASE_PRICES_CENTS`. [[lat.md/events-markets#Markets and prices]]

## F-02 — Critical — no holiday pulse

- **Evidence:** `seasonalMarketFactor` (`markets.ts:351-375`) returns `1 + 0.04×preHarvestGaussian - 0.10×harvestGaussian` (`:289-290,372-374`) from two peak-day fields (`:365-371`). No `holiday` string appears in `src/farmbench/**` or non-test `lat.md/**`. `market-rhythm.ts#MARKET_REPORTS` is a separate notice cadence (`lat.md/events-markets.md:37-41`).
- **Effect:** even with a flower profile, the agent could not identify or capture a holiday demand spike; the pulse would be a generic harvest discount.
- **Fix:** add `holidayPulseDays`/`holidayPulsePct` to the flower profile and extend `seasonalMarketFactor` (`:372-374`) to include them, with provenance. [[lat.md/events-markets#Markets and prices]]

## F-03 — High — literal fallback provenance

- **Evidence:** `MARKET_BASE_PRICE_FALLBACK_PROVENANCE` (`markets.ts:277-284`) is `sourceId: 'code-literal:markets.ts#BASE_PRICES_CENTS'`, `confidence: 'low'`; `createMarketState` assigns it when no catalog provenance is supplied (`:323-327`). `sunflower` in `DEFAULT_PRICE_PROFILES` (`:227-231`) is a bushel-denominated literal while `catalog/data/crops/sunflower.json:64-68` prices 25¢/lb.
- **Effect:** any flower price added without a catalog row inherits unverifiable low-confidence provenance, and unit mismatch can mislead the agent.
- **Fix:** add catalog `sunflower_flowers` economics provenance and a `marketPriceProvenance` readout (`:340-348`). [[lat.md/catalog-domains#Products, markets, and finance]]

## F-04 — High — capacity unit and rejection

- **Evidence:** `directCapacityRemaining` (`direct-channels.ts:47-58`) is called at `market-channels.ts:561-576` with `CAPACITY_EXCEEDED` and no partial fill; catalog capacities are 4000/600/2500 bushel-style (`markets.json:47,81,107`); `CANONICAL_UNITS` has no bunch (`core/units.ts:13-19`). The same helper is used by elevator receiving (`logistics.ts:419`).
- **Effect:** a peak close cannot be captured in bunch units, and an over-capacity attempt loses the whole window.
- **Fix:** add a bunch-denominated florist capacity and a `saleableQuantity` partial fill. [[lat.md/marketing-channels#Direct channels]]

## F-05 — High — no unsold perishability

- **Evidence:** `advanceProcessingNight` (`value-added-processing.ts:732-804`) only sees `ProcessingBatchState` records (`:298-314`) with a `shelfLifeDays` from `PROCESSING_LINES` (`:38-135`); `gradedLotSaleGate` matches only `-GRADED` ids (`:225-283`). A harvest flower lot id is `L-<order-id>` (`crop-completion.ts:1965`), so neither gate fires.
- **Effect:** unsold bunches retain full book value after the holiday; the perishability half of the lens is cosmetic.
- **Fix:** add a dated flower finishing line or extend the graded-lot expiry gate to flower lots, then verify the `losses`/`inventory` write-down at `value-added-processing.ts:758-777`. [[lat.md/compliance-trade#Food safety]]

## F-06 — Medium — no price-path observation

- **Evidence:** `buildObservation` (`observe.ts:2280`) publishes per-lot quotes (`observe-views.ts:631-655`) and `marketReport` (`observe.ts:2541-2546`) but not `market.pricesCents` or `lastClose` (`markets.ts:446-451`) per crop.
- **Effect:** an agent cannot see which day is a pulse before selling.
- **Fix:** add `get_price_path` publishing the seeded close series and pulse days. [[lat.md/tool-catalog#Observation and memory]]

## F-07 — Medium — silent caller-close rejection

- **Evidence:** `IGNORED_SALE_PRICE_ARGS` (`markets.ts:105-117`) covers `underlyingPriceCents`/`markCents`, but `sell_direct` echoes `ignoredArgs` only for finished goods (`market-channels.ts:889`) and `sell_spot` does not echo them (`markets.ts:663`).
- **Effect:** a forged close cannot mint cash (engine quote at `markets.ts:610,647`) but is not named.
- **Fix:** echo ignored aliases on every sale result with a `IGNORED_CALLER_PRICE` field. [[lat.md/validity#Exploits, metamorphic, and counterfactual]]

## F-08 — Medium — report rhythm is advisory for flowers

- **Evidence:** `MARKET_REPORTS` and `advanceMarketRhythmNight` (`market-rhythm.ts`, `lat.md/events-markets.md:37-41`) draw on the isolated `markets.report` stream and apply report-day steps to existing market prices; with no flower profile there is no price to move.
- **Effect:** a notice-only cadence could be mistaken for a flower demand pulse.
- **Fix:** require a sourced flower profile before any report-day step is published for flowers. [[lat.md/events-markets#Market report rhythm]]

## F-09 — Info — runtime probe unavailable

- **Evidence:** `command -v bun` empty; `package.json` pins `bun@1.3.14`; `bun run farmbench run --driver scripted_farm_year --seed 1` (`README.md:44`) not executed. No result fabricated.
- **Effect:** source/artifact verification only.
- **Fix:** re-run seeds 1 and 3 on a Bun host and attach close-path and cash deltas.

## F-10 — Medium — profit prose drift

- **Evidence:** `README.md:3` and `lat.md/validity-evidence.md:11` quote −2,103,118 / −2,968,792 / +431,722¢; `docs/reference/scripted-year-baseline.json#attempts` records −20,105,289 / −26,548,381 / −13,077,812¢, all `profitable:false`.
- **Effect:** published baseline cannot be trusted.
- **Fix:** regenerate prose from the artifact. [[lat.md/validity-evidence#Baselines]]

## F-11 — Low — market-wide spike overlay

- **Evidence:** `createMarketSystem` multiplies every profiled crop by `spikeMultiplier` when `price_spike` is active (`market-system.ts:218-269`), bounded by `EVENT_MAGNITUDE_CEILING` (`:249`).
- **Effect:** a holiday flower spike cannot be calibrated independently of grain prices.
- **Fix:** add a flower-specific event or pulse magnitude to the profile. [[lat.md/events-markets#Events]]

## Recommended fix order

1. F-01 — flower price profile and catalog row.
2. F-02 — holiday pulse terms in `seasonalMarketFactor`.
3. F-05 — dated flower lots with expiry and write-down.
4. F-04 — bunch-denominated capacity with partial fill.
5. F-03 — sourced provenance and unit-correct base price.
6. F-06 — price-path observation tool.
7. F-07 — report ignored caller prices.
8. F-08 + F-11 — pulse-specific notices and spike magnitude.
9. F-10 — refresh profit prose; F-09 — re-run probes on Bun.
