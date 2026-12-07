# Findings and fixes — rainfall-regime farmer

Severity-ranked. Each finding cites the exact file/symbol and a concrete fix.

## High

### F-1: Forecast rows drop wet/dry band and streak
`get_weather_forecast` calls `forecastWeatherWithConfidence(seed, targetDay, horizonDays, state.clock.day)` with no catalog/field option (`src/farmbench/tools/registry/observe.ts:551-556`). `forecastWeather` attaches `isWetDay`/`pWetTomorrow` only when a `catalog` is present (`src/farmbench/engine/weather.ts:634-636`), so every forecast row lacks the regime state the agent needs to sequence work.

**Fix:** thread the climate catalog (or `wetStateForDay`) into the forecast call and always include `isWetDay`, `pWetTomorrow`, `wetStreakDays`, `dryStreakDays` and the precipitation Gamma band in the point forecast; keep them advisory like the temperature bands. Note the doc path `src/farmbench/engine/forecastWeather.ts` cited in the prompt does not exist — forecasts live in `weather.ts`.

## Medium

### F-2: No season-scale regime read
`wetStateForDay` can resolve any day (`src/farmbench/engine/weather.ts:306-317`) but no tool exposes the season sequence or aggregate wet-day count; `get_climate` shows only today (`src/farmbench/engine/observe-views.ts:1714-1717`).

**Fix:** add a read (e.g. `get_regime_outlook`) returning the remaining-season wet/dry sequence summary, expected wet days and the current regime multiplier, sourced from `weatherYearFor` + `wetStateForDay`.

### F-3: The persona profit lens is a soil-fertility proxy
`rainfall-regime-farmer` is a `soilLens` over `soil.N/P/K + organic matter` with arms `['wet-regime', 'dry-regime']` (`src/farmbench/runner/lifecycle-drivers-environmental.ts:782-788`), not a precipitation counterfactual.

**Fix:** replace with a lens that varies precipitation (e.g. patch the regime passed to `dailyWeather`, or compare a `drought` vs `wet` climate state) while holding soil nutrients constant.

### F-4: Generator wet state ignores the anchor's 0.25 mm wet-day threshold
`AMES_ANCHOR.wetDayThresholdMm = 0.25` (`src/farmbench/engine/calibrated-weather.ts:30`), but a wet day is the Markov binary state and the Gamma amount is not floored (`src/farmbench/engine/weather.ts:402-407`). With shape 0.65 many "wet" days are under 0.25 mm.

**Fix:** either floor wet-day precipitation at the 0.25 mm threshold before scaling, or define the anchor's wet-day count in terms of the Markov stationary probability (`wetDayStationaryProbability`) so the two statistics match.

## Low

### F-5: Markov transition convention is unconfirmed
`src/farmbench/engine/calibrated-weather.ts:132-138` states the wetAfterWet/wetAfterDry reading may be inverted and needs source confirmation.

**Fix:** confirm against the Plan 29 source; if inverted, swap the pairs in `WET_DRY_MARKOV` and add a stationary-probability test against the 101.8 wet-day anchor.

### F-6: Regime label collapses distinct climate kinds
`src/farmbench/engine/observe-views.ts:1707-1713` maps `heat`→`dry` and `variable`→`normal`, so the agent cannot distinguish them in `get_climate`.

**Fix:** publish the persisted `climateKind` alongside the derived draw regime, and only map to wet/normal/dry for the probability multiplier.
