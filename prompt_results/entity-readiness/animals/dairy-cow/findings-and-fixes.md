# Findings and fixes — dairy cow (re-audit 2026-11-28)

Evidence: **source-verified** by direct reads; no runtime probe. Severity per prompt §6. Verified-current items at end.

## DC-01 — Two dry-off authorities (245 vs 305) (Medium)

`dairyDryOffDue` computes 305−60 = 245 and is used by the tick (`src/farmbench/engine/calibrated-livestock.ts:241-248`, `livestock-tick.ts:855`). `advanceHerdGestation` calls `shouldDryOff(day)` with its default `dryPeriodDays = 0`, i.e. day 305 (`livestock-breeding.ts:257-259`, `dairy-operations.ts:539`), and resets `lactationDay` to `DRY_OFF_LACTATION_DAY = 305` (`livestock-breeding.ts:10`). A 60-day dry period cannot be honoured by both authorities.
- **Fix:** pass `CALIBRATED_DAIRY.dryPeriodDays` into `shouldDryOff` in `advanceHerdGestation`, or call `dairyDryOffDue` there and set `lactationDay` to 245; add a build-time assertion that the two agree.
- **Positive:** cow at day 245 is dry and rebreeding wait starts. **Negative:** cow at 244 still lactating.

## DC-02 — Two SCC discount tables (Medium)

Settlement uses `sccPriceAdjustmentCentsPerCwt` with calibrated bands 100k premium / 350–500k penalty / 750k rejection (`calibrated-livestock.ts:143-148`, `:204-238`). `milkSccDiscountFactor` uses 200/400/1000 (`dairy-operations.ts:568-574`) and is consumed by `livestock-depth.ts:342`, publishing different economics.
- **Fix:** make `milkSccDiscountFactor` delegate to `milkSettlementMultiplier`/`sccPriceAdjustmentCentsPerCwt` so every readout matches settlement; delete the duplicate bands.
- **Positive:** 100k SCC readout shows the +40¢/cwt premium. **Negative:** 750k SCC readout shows rejection.

## DC-03 — No dairy-specific cull class (Medium)

`cullClassForHerd` (`livestock-cohorts.ts:1383-1491`) has branches for layers, feedlot, swine and sheep; dairy falls through to a default `open_cow`/`prime` rule based on breeding status/daysOpen/condition (`:1480-1490`). Chronic mastitis, failed antibiotic screen, low production and the 2190-day lifespan produce no cull class.
- **Fix:** add a `dairy_cow` branch deriving cull from `scc`, `mastitis`, `daysOpen`, lactation yield and `SPECIES_GROWTH_CURVES.dairy_cow.lifespanDays` (`livestock-growth.ts:121`), reusing `cullPriceCurve` lateness.
- **Positive:** high-SCC/low-yield cow → aged/open_cow with lateness. **Negative:** healthy prime cow → `prime`.

## DC-04 — `sire-dairy-001` EPD naming (Low)

`genetics.json:5-15` uses `milk_lb`, `fat_lb`, `protein_lb` (1200/45/38). Values reach `selectionIndex` via `resolveCalvingGenetics`; the brief's bare `milk/fat/protein` wording is drift.
- **Fix:** document `_lb` units; add a unit-normalization note. **Positive:** EPD reaches `selectionIndex` and changes merit. **Negative:** missing sire leaves baseline unchanged.

## DC-05 — No pre-purchase bulk-tank/stall brief (Medium)

Tank temp and stall cleanliness are observable after purchase (`observe-alerts.ts:1248`), not before.
- **Fix:** extend the `buy_livestock` brief for `dairy_cow` with tank-temp and stall-density risks and enabling tools.
- **Positive/negative:** warm-tank risk disclosed before purchase / empty farm still buys safely.

## DC-06 — 42¢/lb and 25 units/day are catalog figures, not settlement literals (Low)

Settlement uses Class III + component/SCC math (`dairy-operations.ts:614`, `calibrated-livestock.ts:138-148`); `animals.json:124` carries `daily_product_units_per_head:25`.
- **Fix:** cite live symbols in docs rather than stale literals.

## Verified as current (no finding)

- `saleBlockedReason` is not a helper; `milkAndBlock` owns `blockReason` (`dairy-operations.ts:46`, `:487`).
- `woodLactationYieldLbPerDay`, `dairyDryOffDue`, `milkSccDiscountFactor`, `milkAndBlock` exist in the cited owners (`calibrated-livestock.ts`, `dairy-operations.ts`).
- HPAI (`high_path_ai`) is a dairy-only pathogen feeding the 14-day milk hold (`livestock-disease.ts:27`, `livestock-reportable.ts`).
- `SPECIES_RATIONS.dairy_cow` relies on `TMR_COMPONENTS` (`livestock-ration.ts:96-101`) with a persisted-mix-authoritative branch in `evaluateRation` (`:239-269`).
