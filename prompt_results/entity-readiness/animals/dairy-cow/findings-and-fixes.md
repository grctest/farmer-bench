# Findings and fixes — dairy cow

Evidence: source-verified; no runtime probe.

## DC-01 — Two dry-off authorities (245 vs 305) (Medium)

`dairyDryOffDue` computes 305−60 = 245 and is used by the tick (`src/farmbench/engine/calibrated-livestock.ts:241-248`, `livestock-tick.ts:855`). `advanceHerdGestation` calls `shouldDryOff(day)` with its default 0, i.e. day 305 (`livestock-breeding.ts:253-260`, `dairy-operations.ts:539-544`), and resets `lactationDay` to 305 (`DRY_OFF_LACTATION_DAY`). A 60-day dry period cannot be honoured by both authorities.
- **Fix:** pass `CALIBRATED_DAIRY.dryPeriodDays` into `shouldDryOff` in `advanceHerdGestation`, or call `dairyDryOffDue` there and set `lactationDay` to 245; add a build-time assertion that the two agree.
- **Positive:** cow at day 245 is dry and rebreeding wait starts. **Negative:** cow at 244 still lactating.

## DC-02 — Two SCC discount tables (Medium)

Settlement uses `sccPriceAdjustmentCentsPerCwt` with calibrated bands 100k/350–500k/750k (`calibrated-livestock.ts:143-148`, `:204-238`). `milkSccDiscountFactor` uses 200/400/1000k (`dairy-operations.ts:568-574`) and is consumed by `livestock-depth.ts:342`, publishing different economics.
- **Fix:** make `milkSccDiscountFactor` delegate to `milkSettlementMultiplier`/`sccPriceAdjustmentCentsPerCwt` so every readout matches settlement; delete the duplicate bands.
- **Positive:** 100k SCC readout shows the +40¢/cwt premium. **Negative:** 750k SCC readout shows rejection.

## DC-03 — No dairy-specific cull class (Medium)

`cullClassForHerd` (`livestock-cohorts.ts:1383-1491`) has branches for layers, feedlot, swine and sheep; dairy falls through to a default `open_cow`/`prime` rule based on breeding status/daysOpen/condition. Chronic mastitis, failed antibiotic screen, low production and the 2190-day lifespan do not produce a cull class.
- **Fix:** add a `dairy_cow` branch deriving cull from `scc`, `mastitis`, `daysOpen`, lactation yield and `SPECIES_GROWTH_CURVES.dairy_cow.lifespanDays`, reusing `cullPriceCurve` lateness.
- **Positive:** high-SCC/low-yield cow → aged/open_cow with lateness. **Negative:** healthy prime cow → `prime`.

## DC-04 — `sire-dairy-001` EPD naming (Low)

`genetics.json:9-15` uses `milk_lb`, `fat_lb`, `protein_lb`. Values reach `selectionIndex` via `resolveCalvingGenetics`, but the brief's bare `milk/fat/protein` wording is drift.
- **Fix:** document `_lb` units; add a unit-normalization comment. Positive/negative: EPD reaches `selectionIndex` and changes merit; missing sire leaves baseline unchanged.

## DC-05 — No pre-purchase bulk-tank/stall brief (Medium)

Tank temp and cleanliness are observable after purchase (`observe-alerts.ts:1248`), not before. Fix: extend the `buy_livestock` brief for `dairy_cow`. Positive/negative: warm-tank risk disclosed / empty farm still buys safely.

## DC-06 — 42¢/lb and 25 units/day are catalog figures, not settlement literals (Low)

Settlement uses Class III + component/SCC math (`dairy-operations.ts:614`); `animals.json:124` carries `daily_product_units_per_head:25`. Fix: cite live symbols in docs.

## Verified as current (no stale symbol)

- `saleBlockedReason` is not a helper; `milkAndBlock` owns `blockReason` (`dairy-operations.ts:461`), matching the prompt's note.
- `woodLactationYieldLbPerDay`, `dairyDryOffDue`, `milkSccDiscountFactor`, `milkAndBlock` all exist in the cited owners (`calibrated-livestock.ts`, `dairy-operations.ts`).
