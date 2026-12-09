# Findings and fixes — rainfall-regime farmer

Severity-ranked. Each finding cites the exact file/symbol and a concrete fix.
Counts after the enhancement pass: High 1, Medium 4, Low 2 (originally High 1,
Medium 3, Low 2).

## High

### F-1: Forecast rows drop wet/dry band and streak
`get_weather_forecast` calls `forecastWeatherWithConfidence(seed, targetDay, horizonDays, state.clock.day)` with no catalog/field option (`src/farmbench/tools/registry/observe.ts:551-556`). `forecastWeather` attaches `isWetDay`/`pWetTomorrow` only when a `catalog` is present (`src/farmbench/engine/weather.ts:634-636`), so every forecast row lacks the regime state the agent needs to sequence work.

**Fix:** thread the climate catalog (or `wetStateForDay`) into the forecast call and always include `isWetDay`, `pWetTomorrow`, `wetStreakDays`, `dryStreakDays` and the precipitation Gamma band in the point forecast; keep them advisory like the temperature bands. Note the doc path `src/farmbench/engine/forecastWeather.ts` cited in the prompt does not exist — forecasts live in `weather.ts`.

**Re-verified:** `observe.ts:551-556` still passes no fifth argument; `weather.ts:634-636` still gates the two wet fields on `catalog`; `forecastWeatherWithConfidence` at `:641-681` forwards only point/confidence fields. Source-verified.

**Improved fix:** do not thread the catalog just to obtain the wet fields. With `climateCatalog` set, `forecastWeather` switches its truth path to `weatherForField(..., fieldId: 'forecast')` (`weather.ts:585-596`), i.e. a fictitious field microclimate, and even then only `isWetDay`/`pWetTomorrow` are attached - the streak fields and the Gamma band are never emitted. Instead compute `wetStateForDay(seed, targetDay, mappedRegime)` directly in the forecast assembly and attach `isWetDay`, `pWetTomorrow`, `wetStreakDays`, `dryStreakDays`, `meteorologicalSeason` and the published Gamma band as advisory fields. Also pass `climate`/`yearIndex` so the forecast truth is regime-aware: today the forecast calls `dailyWeather(seed, targetDay)` with the default `normal` regime (`weather.ts:597-598`), while `get_climate` and `seasonToDatePrecipMm` use the mapped regime (`observe-views.ts:1707-1717`, `:1672-1684`) - the agent currently compares regime-aware realized rain against regime-blind forecasts. Negative regression: with `climate` absent the truth must stay bit-identical to today's `dailyWeather` path; premium band tightening must be unchanged.

## Medium

### F-2: No season-scale regime read
`wetStateForDay` can resolve any day (`src/farmbench/engine/weather.ts:306-317`) but no tool exposes the season sequence or aggregate wet-day count; `get_climate` shows only today (`src/farmbench/engine/observe-views.ts:1714-1717`).

**Fix:** add a read (e.g. `get_regime_outlook`) returning the remaining-season wet/dry sequence summary, expected wet days and the current regime multiplier, sourced from `weatherYearFor` + `wetStateForDay`.

**Re-verified:** the only `wetStateForDay` callers in `src/farmbench` are `dailyWeather` (`weather.ts:390`) and `observe-views.ts:1717`; `weatherYearFor` (`weather.ts:1640-1659`) has no production caller, so the season-scale read is still missing and the helper the fix proposes to use is itself unexposed. Source-verified.

### F-3: The persona profit lens is a soil-fertility proxy
`rainfall-regime-farmer` is a `soilLens` over `soil.N/P/K + organic matter` with arms `['wet-regime', 'dry-regime']` (`src/farmbench/runner/lifecycle-drivers-environmental.ts:782-788`), not a precipitation counterfactual.

**Fix:** replace with a lens that varies precipitation (e.g. patch the regime passed to `dailyWeather`, or compare a `drought` vs `wet` climate state) while holding soil nutrients constant.

**Re-verified:** `COUNTERFACTUAL_SPECS` still registers `rainfall-regime-farmer` through `soilLens(... FERTILE, DEPLETED, ['wet-regime','dry-regime'])` at `lifecycle-drivers-environmental.ts:782-788`. Source-verified.

**Improved fix:** `dailyWeather` is a pure function of `(seed, day, regime)` (`weather.ts:369-373`), so a lens cannot "patch the regime passed to dailyWeather"; patch `state.climate.regime.kind` instead (the harness applies state patches) and let `weatherForStateRead`/`weatherForRunDay` resolve it (`weather.ts:1932-1977`). Hold soil N/P/K at one value across both arms so the delta is attributable to rainfall. Negative regression: an unchanged-weather arm pair must produce an identical NAV delta, and the existing 120 committed lens results must stay byte-identical unless the artifact is regenerated deliberately.

### F-4 (Medium, scope corrected): Generator wet state ignores the anchor's 0.25 mm wet-day threshold
`AMES_ANCHOR.wetDayThresholdMm = 0.25` (`src/farmbench/engine/calibrated-weather.ts:30`), but a wet day is the Markov binary state and the Gamma amount is not floored (`src/farmbench/engine/weather.ts:402-407`). With shape 0.65 many "wet" days are under 0.25 mm.

**Fix:** either floor wet-day precipitation at the 0.25 mm threshold before scaling, or define the anchor's wet-day count in terms of the Markov stationary probability (`wetDayStationaryProbability`) so the two statistics match.

**Correction (enhancement pass):** the finding is true but understates the mismatch. The Markov chain's own wet-day frequency, `wetDayStationaryProbability` (`calibrated-weather.ts:181-190`), is MAM 0.48/(0.48+0.74) ≈ 0.393, JJA 0.42/(0.42+0.79) ≈ 0.347, SON 0.39/(0.39+0.82) ≈ 0.322, DJF 0.35/(0.35+0.85) ≈ 0.292 - about 124 wet days per year at the normal regime multiplier, versus the anchor's 101.8 (`AMES_ANCHOR.wetDaysPerYear`). So the wet-day count differs even before the sub-0.25 mm share is counted, and the two proposed fix directions are not equivalent: flooring at 0.25 mm changes the Gamma draw, while redefining the anchor to the stationary probability hides the 101.8 normal entirely. The amount scale is derived from the monthly normal (`weather.ts:391-401`), so a flooring change must recompute that scale or it will inflate the annual precipitation total. Source-verified; the sub-threshold share itself is not simulated (same limit as the original).

**Improved fix:** keep the generator's Gamma draw, publish the wet-day statistic the anchor actually uses (days with `precipMm >= 0.25`) and retune the Markov pairs (or the seasonal multipliers) so the effective count matches 101.8 ± 10%; add a test asserting the annual effective wet-day count and annual precipitation against `AMES_ANCHOR`.

## Low

### F-5: Markov transition convention is unconfirmed
`src/farmbench/engine/calibrated-weather.ts:132-138` states the wetAfterWet/wetAfterDry reading may be inverted and needs source confirmation.

**Fix:** confirm against the Plan 29 source; if inverted, swap the pairs in `WET_DRY_MARKOV` and add a stationary-probability test against the 101.8 wet-day anchor.

**Re-verified:** the caveat comment is still at `calibrated-weather.ts:132-138`; `wetProbability` reads `previousDayWet ? wetAfterWet : wetAfterDry` (`:160-174`). The inversion cannot be settled from this repository (the Plan 29 source is external), so the finding stays open and Low. The stationary-probability test proposed here would also catch the F-4 mismatch.

### F-6: Regime label collapses distinct climate kinds
`src/farmbench/engine/observe-views.ts:1707-1713` maps `heat`→`dry` and `variable`→`normal`, so the agent cannot distinguish them in `get_climate`.

**Fix:** publish the persisted `climateKind` alongside the derived draw regime, and only map to wet/normal/dry for the probability multiplier.

**Re-verified:** `climateKind` is read at `observe-views.ts:1707` but is not returned; `forecastBand.regime` at `:1795` publishes only the mapped `weatherRegime`. `climateKind` has no other use in `src/farmbench` (grep). Source-verified.

## New findings (enhancement pass)

### NEW-01: Anchor gap is linearly pro-rated from 959 mm, so it is seasonally biased and never closes
- **Severity:** Medium
- **Evidence class:** source-verified (arithmetic from source constants).
- **File/symbol:** `src/farmbench/engine/calibrated-weather.ts:53-67` (`amesPrecipitationAnchorGapForSeason`), `:33-41` (`LIVE_NORMAL_ANNUAL_PRECIP_MM`, `amesPrecipitationAnchorGapMm`), `src/farmbench/engine/weather.ts:196-213` (`MONTHLY_NORMALS`), `src/farmbench/engine/observe-views.ts:1740-1748`.
- **Why:** the published gap is `realized - 959 * day/365`. Two problems: (a) the generator itself renormalizes each month's precipitation to `MONTHLY_NORMALS`, which total 805 mm (`weather.ts:391-401`, `:196-213`; the 154 mm difference is already published as `amesPrecipitationAnchorGapMm`), so a perfectly normal year still shows about -154 mm by day 365; (b) the linear pro-rate ignores the strong seasonal curve - January's normal is 25 mm (0.81 mm/day) against a 2.63 mm/day linear expectation, so a normal January alone contributes about -56 mm. `dailyAnchorGapMm` is even flatter: it always passes `dayOfYear = 1` (`observe-views.ts:1740-1743`), so its expected value is a constant 2.63 mm/day in every month. An agent reading the gap sees a permanent drought signal in winter and can mis-plan early-season work.
- **Fix:** integrate the same monthly-normal curve the generator uses to the current day for the expected value (and use the current month's daily normal for `dailyAnchorGapMm`), or publish both gaps explicitly labelled "vs Ames 959 mm normals" and "vs generator monthly normals". Keep the 959 anchor as the calibration target and report the 154 mm annual shortfall separately.
- **Positive regression:** in a normal-regime year the season gap stays near 0 at each month end (within noise), and a wet/dry regime still moves it in the expected direction by month end.
- **Negative regression:** day 1 gives 0; the published `amesPrecipitationAnchorGapMm` remains 154; the daily gap on a normal June day is near 0, not -2 mm.

## Enhancement pass summary

| ID | Disposition | Note |
| --- | --- | --- |
| F-1 | Confirmed | High kept; fix improved (no catalog threading, regime-aware forecast) |
| F-2 | Confirmed | `weatherYearFor` still has no production caller |
| F-3 | Confirmed | Medium kept; fix must patch `state.climate.regime`, not `dailyWeather` args |
| F-4 | Corrected | true, but scope incomplete: Markov stationary count ~124/yr vs 101.8 anchor |
| F-5 | Confirmed | open; external Plan 29 source unavailable |
| F-6 | Confirmed | `climateKind` still not published |
| NEW-01 | New | anchor gap linearly pro-rated: seasonal bias and 154 mm annual shortfall (Medium) |

Totals: confirmed 5, corrected 1, invalidated 0, new 1. Runtime not re-probed
(seed 42, current ruleset, "standard diversified farm", 365 days); all
dispositions are source-verified.

<!-- closure-pass:start -->
## Closure pass

| Finding | Severity | Disposition | Evidence / canonical |
| --- | --- | --- | --- |
| F-1 | High | OPEN | `observe.ts:551-556` still passes no field/catalog option; `weather.ts:634-636` still gates `isWetDay`/`pWetTomorrow` on `catalog`. |
| F-2 | Medium | OPEN | `wetStateForDay` callers remain only `weather.ts:390` and `observe-views.ts:1717`; `weatherYearFor` (`weather.ts:1640`) has no production caller. |
| F-3 | Medium | OPEN | `rainfall-regime-farmer` is still the `soilLens` over soil N/P/K at `lifecycle-drivers-environmental.ts:782-788`, not a precipitation counterfactual. |
| F-4 | Medium | OPEN | `AMES_ANCHOR.wetDayThresholdMm` is 0.25 (`calibrated-weather.ts:30`) while the wet day is the unfloored Markov state (`weather.ts:402-407`); stationary count ~124/yr vs 101.8. |
| F-5 | Low | DEFERRED | Markov convention unconfirmed (`calibrated-weather.ts:132-138`); prerequisite: external Plan 29 calibration source. |
| F-6 | Low | OPEN | `observe-views.ts:1707-1713` still maps `heat`→`dry` and `variable`→`normal`; `climateKind` is not returned. |
| NEW-01 | Medium | OPEN | `calibrated-weather.ts:53-67` still pro-rates 959 mm linearly although generator normals total 805 mm (`weather.ts:196-213`, `:391-401`); `observe-views.ts:1740-1748` publishes both gaps. |
<!-- closure-pass:end -->
