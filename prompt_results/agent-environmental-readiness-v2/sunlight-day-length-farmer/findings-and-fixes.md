# Findings and fixes — sunlight / day-length farmer (current re-run)

Re-audit of every stale finding against current `src/`, `lat.md/` and the committed reference artifact. Evidence: **[S] source-verified**, **[R] runtime-probed** (Node 26 type-stripping, seeds 1–3), **[A] committed-artifact**. No live provider; no source, `lat.md/`, golden or reference files modified.

## Verdict

Nine findings remain open (2 Critical, 3 High, 2 Medium-High, 1 Medium, 1 Low). None of the stale findings was fixed this pass; four previously-reported items remain resolved (listed below). GDD/vernalization/photoperiod helpers are real, but light is not a development driver and no light-sensitive crop can finance in-year.

## Summary table

| ID | Severity | Finding | Status | Evidence |
|---|---|---|---|---|
| S-01 | Critical | Solar never paces crop development | OPEN | [S] |
| S-02 | Critical | Light-sensitive crop cannot mature in-year | OPEN | [R][S] |
| S-03 | High | Photoperiod is a one-way brake | OPEN | [R][S] |
| S-04 | High | Vernalization has no hard stage gate | OPEN | [S] |
| S-05 | High | No light-driven profit proof | OPEN | [A][S] |
| S-06 | Medium-High | Perception/schema gaps | OPEN | [S] |
| S-07 | Medium-High | Day length not anchored | OPEN | [R][S] |
| S-08 | Medium | Observed GDD is the wrong accumulator | OPEN | [S] |
| S-09 | Low | Dead/duplicate light helpers | OPEN | [S] |

### S-01 — Solar never paces development
`DailyWeather.solarMj` (`weather.ts:322-364`) is consumed only by `diversified-enterprises.ts#solarEnergyKwh` and observation; `gddForDay`/`effectiveGddForDay`/`quarterlyCropGdd` read temperature only. [S]
**Fix:** bounded catalog-declared solar modifier in `effectiveGddForDay` or `dailyQualityProduct`, isolating the weather RNG stream.

### S-02 — Light-sensitive crop cannot mature in-year
[R] Seed 1 winter wheat (base 0/upper 25, target 1650, planted day 250) accrues ~249 GDD by day 365; `stageForGdd(249,1650) = 'vegetative'`. [S] `winter_wheat.json`: vernalization, 1650 GDD, Aug–Oct window, `year_offset:1`.
**Fix:** lower target, add a vernalized spring-sensitive crop, or bounded cross-year carry-over.

### S-03 — Photoperiod one-way brake
`photoperiodFactor` bounds to `1+sensitivity` (`phenology.ts:944-962`) but `effectiveGddForDay` clamps `Math.min(1,…)` (`:1006-1013`); critical hours/sensitivity hardcoded (`agronomy.ts:183-188`). [R] long-day factor 1.333 → applied GDD 10 (same as 12 h). [S]
**Fix:** allow the bounded ceiling for catalog long-day crops; publish response class, critical hours and applied factor.

### S-04 — No hard vernalization gate
Chill cumulative (`agronomy.ts:1494-1501`); `vernalizationSatisfied` is a readout; `stageForGdd` has no `vernalized` flag (`phenology.ts:433-447`); 600 h hardcoded (`agronomy.ts:178`) plus elapsed-days fallback. [S]
**Fix:** persist a `vernalized` boolean on `CropStand` and gate `vegetative → flowering`.

### S-05 — Proxy profit
`cropLens('sunlight-day-length-farmer', …, 160, 60, …)` (`lifecycle-drivers-environmental.ts:747-750`); artifact seed 3 delta 1,600,000, `pass:true`; seeds 1/2/3 all `profitable:false`. [A][S]
**Fix:** real light driver + paired NAV band + profitable seed.

### S-06 — Perception/schema gaps
`FieldObservation` (`observe.ts:713-824`) lacks day length, latitude, base/upper temp, vernalization fraction, photoperiod factor; `get_planting_thermal_advice` is phantom (fallback JSON only, no handler); `get_climate` registered (`advanced-systems.ts:1950`) but absent from fallback JSON. [S]
**Fix:** extend observation; register/remove phantom tool; add `get_climate` to fallback.

### S-07 — Day length not anchored
`dayLengthHours` correct but always called with `DAYLIGHT_LATITUDE_DEG = 42` (`agronomy.ts:181,719`); `AMES_ANCHOR.latitudeDeg = 42.03` unused. [R] day 172: 15.0654 vs 15.0688 h. [S]
**Fix:** pass anchor latitude (or field location); add solstice/equinox bands.

### S-08 — Wrong GDD accumulator
`observe-views.ts` copies `field.gddAccrued` (incremented for bare fields at `agronomy.ts:941-944`); stage driver is `stand.gddAccrued`. [S]
**Fix:** publish `standGddAccrued`/`gddFraction`.

### S-09 — Dead/duplicate helpers
`advanceStandDay*`, `vernalizationFraction`/`daylightResponseFactor` aliases (`phenology.ts:965-967`) have no production callers; `agronomy.ts.new` duplicates the module. [S]
**Fix:** collapse to one wiring path or delete.

## Previously reported — now resolved (verified, do not reproduce)

Chill is cumulative and irreversible (`phenology.ts:912-941`, `agronomy.ts:1494-1501`); `get_field_status` publishes `vernalizationProgress`/`vernalizationSatisfied` (`tools/registry/observability.ts:899-925`); predicted flowering day derived and published (`observe-views.ts:2070-2072`); solar generation seeded/cloud-coupled/Ames-anchored with `solarMjToday` observed (`weather.ts#dailyWeather`, `observe-views.ts:1620`). [S]

## Confirmed working (not findings)

`dayLengthHours` correct astronomy [S][R]; `gddForDay` bounded trapezoid with base/upper cutoff [S]; `effectiveGddForDay` integrates vernalization × photoperiod [S]; `get_field_harvest_outlook` predicts moisture from field-resolved weather (`quotes.ts:1043-1085`) [S].

## Recommended fix order

S-01 + S-02 → S-03 + S-04 → S-06 + S-07 + S-08 → S-05 → S-09.
