# Findings and fixes — rainfall-regime farmer

Severity-ranked, source-verified findings. Fixes name the exact file and symbol.

## H-1 (High) — Weather-view anchor gap compares one day's rain to a cumulative expectation
**Evidence:** `src/farmbench/engine/observe-views.ts:1472-1475` passes `todayWeather.precipMm` to `amesPrecipitationAnchorGapForSeason` (`src/farmbench/engine/calibrated-weather.ts:54-67`), which subtracts a day-prorated 959 mm anchor. The field view at `observe-views.ts:1838-1844` correctly passes `field.seasonPrecipMm`.
**Why blocking:** stage 3's realized-vs-anchor decision is made from a near-permanent spurious deficit.
**Fix:** add a season-to-date precipitation accumulator to the weather view (source it from `weather.ts#nextFieldRainAccumulator` / `agronomy.ts:1060-1062`) and pass that value; rename the outputs to `dailyAnchorGapMm` and `seasonAnchorGapMm` so they cannot be confused.

## M-1 (Medium-High) — Anchor-gap helper has no production caller; no season-scale regime tool
**Evidence:** `calibrated-weather.ts#amesPrecipitationAnchorGapMm` (`:39-41`) and `#amesSolarAnchorGapForRun` (`weather.ts:1641-1647`) have no callers in `src/` outside tests/validity. `get_climate` (`advanced-systems.ts:1794-1820`) publishes regime/history only.
**Fix:** wire a `get_weather_regime_status` read tool that returns realized mm, day-prorated expected mm, signed precipitation gap and solar gap, backed by the two helpers.

## M-2 (Medium-High) — Wet/dry spells are not regime-conditioned
**Evidence:** `weather.ts#dailyWetStatesForSeed:228-260` seeds only on `(seed, season)`; regime multipliers are applied after the chain in `#applyClimateRegimeState:1522-1575` and `#applyClimateRegime:1104-1184`.
**Fix:** derive `pWet` from `wetProbability(season, previousDayWet, regime)` and add a metamorphic test that a wet regime raises realized wet-day fraction toward `wetDayStationaryProbability` (`calibrated-weather.ts:168`).

## M-3 (Medium) — Provisional Markov convention and missing band/streak fields in forecast output
**Evidence:** `calibrated-weather.ts:132-138` flags the transition interpretation "provisional"; `get_weather_forecast` (`observe.ts:515-549`) returns point/confidence but no `band`, `wetStreakDays` or `dryStreakDays` although `DailyWeather` publishes them (`weather.ts:394-400`).
**Fix:** resolve the source convention and add the three fields to the forecast response and `buildObservation` weather view.

## M-4 (Medium) — No profitability proof for the lens
**Evidence:** `docs/reference/scripted-year-baseline.json` seed 1 `profitCents: -20105289`, `profitable: false`; no rainfall-regime counterfactual driver in the seed/lens registry.
**Fix:** add a deterministic regime-aware driver and publish a profitable fixed-seed season with and without regime adaptation.

## L-1 (Low) — Stale `get_climate` description
**Evidence:** `src/farmbench/tools/registry/advanced-systems.ts:1800` still claims an empty regime in "neutral year zero"; `weather.ts#advanceClimateState:1011-1055` installs a real regime.
**Fix:** rewrite the description to match live behavior.

## Verified as working (not findings)
Ames anchor, Markov chain and Gamma bands are consumed by `weather.ts:314`, `:235-250`, `:337-353`; whiplash suppression runs on annual regimes (`weather.ts:893, 1033`); `forecastWeatherWithConfidence` is reachable at `observe.ts:518` despite the absent `forecastWeather.ts` file; cumulative gap is correct in the field view.
