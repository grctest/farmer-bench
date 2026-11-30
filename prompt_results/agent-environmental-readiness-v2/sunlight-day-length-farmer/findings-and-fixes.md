# Findings and fixes — sunlight / day-length farmer (renewed analysis, 2026-11-30 current-source trace)

Severity-ranked against current `src/`. Evidence: **[S]** source-verified, **[A]** committed-artifact. No live provider, full suite or `bun test` run; no source/test/lat.md edits. Scope: light and thermal-time pace of development.

## Current findings

### F1 — Critical [S] Solar still does not pace live crop development
`solarGddModifier` (`phenology.ts:1061`) is called only inside `advanceStandDayWithClimate` (`:1121`), which has no production caller (`grep` finds only its definition). The live path `agronomy.ts:770-798` calls `effectiveGddForDay` with temperature, chill and day-length inputs but no solar argument; `agronomy.ts` has no `solarMj`/`baselineSolarMj` reference. A sunny vs overcast season still changes panel output only, not flowering or yield. **Fix:** call `advanceStandDayWithClimate` (or pass solar into `effectiveGddForDay`) from `agronomy.ts`, with an isolated weather RNG stream and a catalog-declared sensitivity. **Positive regression:** two runs differing only in `solarMj` finish flowering on different days. **Negative regression:** equal-solar runs with different temperature still differ via GDD (no RNG cross-talk).

### F2 — Critical [S][A] Light-sensitive crop cannot mature in-year; no light-driven profit proof
Seed-1 winter wheat (1650 GDD target, planted day 250) accrues far too little GDD to mature within 365 days, and `lensCounterfactuals['sunlight-day-length-farmer']` (`lifecycle-drivers-environmental.ts:747-750`) is `cropLens(..., 160, 60, ['long-days','short-days'])`, injecting a yield number the engine never produced from light; all published seeds are unprofitable. **Fix:** add a vernalized spring-planted photoperiod-sensitive crop (or bounded carry-over) and a real long-day-vs-short-day driver with a published NAV band and a profitable seed. **Positive regression:** the sensitive crop produces a saleable lot in-year and long-day arm NAV > short-day arm. **Negative regression:** equal-light arms return equal NAV.

### F3 — High [S] Photoperiod remains a live one-way brake
`photoperiodFactor` can exceed 1 (`phenology.ts:1003` returns `min(1+sensitivity, ratio)` when `allowCeiling`), but the live `agronomy.ts:781-798` call passes no `allowPhotoperiodCeiling`, so long days cannot accelerate flowering; critical hours/sensitivity remain hardcoded (`WINTER_WHEAT_*` constants). **Fix:** pass `allowCeiling` for catalog-declared long-day crops in the live path and source the response class/critical hours from the catalog. **Positive regression:** a long-day sensitive crop accrues > thermal GDD. **Negative regression:** a day-neutral crop shows factor 1 regardless of day length.

### F4 — Medium [S] Day-length astronomy ignores the Ames latitude anchor
`agronomy.ts` and `observe-views.ts:1455-1456,1473` always pass `DAYLIGHT_LATITUDE_DEG = 42`, while `AMES_ANCHOR.latitudeDeg = 42.03` (`calibrated-weather.ts:18`) is unused. **Fix:** pass the anchor latitude (or field location) into `dayLengthHours` everywhere and add solstice/equinox band tests. **Positive regression:** changing the anchor latitude changes published day length. **Negative regression:** solstice and equinox day lengths still straddle 12 h.

### F5 — Low [S] Dead/duplicate light helpers remain
`vernalizationFraction`/`daylightResponseFactor` aliases (`phenology.ts:1007-1009`) and `agronomy.ts.new` duplicate the live module with no production callers. **Fix:** delete the aliases and `.new` artifact or route them through the single wiring path. **Positive regression:** one authority per helper. **Negative regression:** removing a dead alias leaves all current tests passing.

## Resolved since the prior audit

- **Former S-04 — no hard vernalization gate:** RESOLVED. `stageForStandGdd` (`phenology.ts:563-585`) now returns `'vegetative'` when `vernalizationIncluded` and chill is unsatisfied and the candidate is flowering/grain_fill/mature; `VERNALIZATION_REQUIRED_CHILLING_HOURS` (`:134`) is exported. [S]
- **Former S-06 — perception/schema gaps:** RESOLVED. `FieldObservation` (`observe.ts:753-759`) and `observe-views.ts:1455-1477` publish `dayLengthHours`, `latitudeDeg` and `standGddAccrued`. [S]
- **Former S-08 — wrong GDD accumulator:** RESOLVED. `observe-views.ts:1477` publishes `standGddAccrued` from `field.cropStand.gddAccrued`. [S]
- **Former S-01 (part) — solar helper existed but was unwired:** `solarGddModifier` is now called by `advanceStandDayWithClimate` (`phenology.ts:1121`); that helper still has no production caller, so the live-path gap is retained as F1. [S]

## Verified working (not findings)

`dayLengthHours` is correct astronomy; `gddForDay` is a bounded trapezoid with base/upper cutoff; `effectiveGddForDay` integrates chill and photoperiod; chill is cumulative and irreversible; `get_field_harvest_outlook` predicts moisture from field-resolved weather (`quotes.ts:1043-1085`); predicted flowering day and vernalization state are published. No runtime probe or artifact regeneration.
