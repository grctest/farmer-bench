# Findings and fixes — dairy cow (rerun3 re-audit 2026-11-28)

Every current finding is **source-verified** by direct read; no runtime probe. Severity per prompt §6. Verified-current items at end.

## DC-01 — Two dry-off authorities (245 vs 305) (Medium)

`dairyDryOffDue` = `CALIBRATED_DAIRY.lactationDays - dryPeriodDays` = 305−60 = 245 and is used by the tick (`calibrated-livestock.ts:241-248`, `livestock-tick.ts`). `advanceHerdGestation` calls `shouldDryOff(day)` with its default `dryPeriodDays = 0` → day 305 (`livestock-breeding.ts:10, :255-259`; `dairy-operations.ts#shouldDryOff`), and resets `lactationDay` to `DRY_OFF_LACTATION_DAY = 305`. A 60-day dry period cannot be honoured by both authorities.
- **Fix:** pass `CALIBRATED_DAIRY.dryPeriodDays` into `shouldDryOff` in `advanceHerdGestation`, or call `dairyDryOffDue` there and set `lactationDay` to 245; add a build-time assertion that the two agree.
- **Positive:** cow at day 245 is dry and rebreeding wait starts. **Negative:** cow at 244 still lactating.

## DC-02 — Two SCC discount tables (Medium)

Settlement uses `sccPriceAdjustmentCentsPerCwt` with calibrated bands 100k premium (+40¢/cwt), 350–500k penalty (−75¢/cwt), 750k rejection (`calibrated-livestock.ts:143-148, :204-238`, consumed by `dairy-operations.ts#milkSettlementMultiplier`). `milkSccDiscountFactor` uses 200/400/1000 (`dairy-operations.ts:568-574`) and is consumed by `livestock-depth.ts`, publishing different economics.
- **Fix:** make `milkSccDiscountFactor` delegate to `milkSettlementMultiplier`/`sccPriceAdjustmentCentsPerCwt`; delete the duplicate bands.
- **Positive:** 100k SCC readout shows +40¢/cwt. **Negative:** 750k SCC readout shows rejection.

## DC-03 — No dairy-specific cull class (Medium)

`cullClassForHerd` (`livestock-cohorts.ts`) has branches for layers/broilers, feedlot, swine and sheep; dairy falls through to a default `open_cow`/`prime` rule based on breeding status/daysOpen/condition. Chronic mastitis, failed antibiotic screen, low production and the 2190-day lifespan produce no dedicated cull class.
- **Fix:** add a `dairy_cow` branch deriving cull from `scc`, `mastitis`, `daysOpen`, lactation yield and `SPECIES_GROWTH_CURVES.dairy_cow.lifespanDays` (2190), reusing `cullPriceCurve` lateness.
- **Positive:** high-SCC/low-yield cow → aged/open_cow with lateness. **Negative:** healthy prime cow → `prime`.

## DC-04 — `sire-dairy-001` EPD naming (Low)

`catalog/data/genetics/genetics.json` uses `milk_lb`, `fat_lb`, `protein_lb` (1200/45/38). Values reach `livestock-genetics.ts#selectionIndex` via `resolveCalvingGenetics`; the brief's bare `milk/fat/protein` wording is drift.
- **Fix:** document `_lb` units; add a unit-normalization note.
- **Positive:** EPD reaches `selectionIndex` and changes merit. **Negative:** missing sire leaves baseline unchanged.

## DC-05 — No pre-purchase bulk-tank/stall brief (Medium)

Tank temperature and stall cleanliness are observable after purchase (`observe-alerts.ts`), not before; the buy-side brief for `dairy_cow` covers generic housing/facility capacity only.
- **Fix:** extend the `buy_livestock` brief for `dairy_cow` with tank-temp and stall-density risks and enabling tools.
- **Positive/negative:** warm-tank risk disclosed before purchase / empty farm still buys safely.

## DC-06 — 42¢/lb and 25 units/day are catalog figures, not settlement literals (Low)

Settlement uses Class III + component/SCC math (`dairy-operations.ts#milkSettlementMultiplier`, `calibrated-livestock.ts#CALIBRATED_DAIRY`); `animals.json` carries `daily_product_units_per_head:25`.
- **Fix:** cite live symbols in docs rather than stale literals.

## Verified as current (no finding)

- `saleBlockedReason` is not a helper; `milkAndBlock` owns `blockReason` (`dairy-operations.ts`), matching the prompt note.
- `woodLactationYieldLbPerDay`, `dairyDryOffDue` (`calibrated-livestock.ts`), `milkSccDiscountFactor`, `milkAndBlock` (`dairy-operations.ts`) exist in their cited owners.
- HPAI (`high_path_ai`) is a dairy-only added pathogen feeding the 14-day milk hold.
- `SPECIES_RATIONS.dairy_cow` uses `TMR_COMPONENTS` with a persisted-mix-authoritative branch in `evaluateRation` (`livestock-ration.ts:239-269`).
