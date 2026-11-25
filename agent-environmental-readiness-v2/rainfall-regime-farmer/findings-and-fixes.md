# Findings and fixes — rainfall-regime farmer

## Severity-ranked findings

### H-1 (High) — Anchor-gap readout compares one day's rain to a cumulative expectation
**Evidence:** `src/farmbench/engine/observe-views.ts:1021-1024` calls `amesPrecipitationAnchorGapForSeason(todayWeather.precipMm, clock.day)`; the helper prorates the 959 mm annual anchor by `day/365` (`src/farmbench/engine/calibrated-weather.ts#amesPrecipitationAnchorGapForSeason` :53-66, `#AMES_ANCHOR` :17-30).
**Why it blocks:** Stage 3's "realized versus anchor" decision is made from a number that is almost always a large spurious deficit; the agent cannot tell whether the season is tracking wet or dry.
**Fix:** Persist season-to-date precipitation on `FarmState` and pass that accumulated value to the helper; publish `anchorGapMm` in `buildObservation` weather and `get_climate`.

### M-1 (Medium-High) — `amesPrecipitationAnchorGapMm` is dead; no season-scale anchor tool
**Evidence:** `calibrated-weather.ts#amesPrecipitationAnchorGapMm` (`:38-40`) has no production caller; `amesSolarAnchorGapForRun` (`weather.ts:1519-1526`) is read-only/test-facing. `get_field_status` exposes raw `seasonPrecipMm` (`observability.ts:285-287`) but no gap.
**Why it blocks:** The design docs cite these helpers as the anchor-gap mechanism, but an agent cannot call them through the public tool surface.
**Fix:** Wire them into a new `get_weather_regime_status` tool (or `get_climate` fields) returning realized mm, expected mm and signed gaps.

### M-2 (Medium-High) — Wet/dry spell structure is not regime-conditioned
**Evidence:** `dailyWetStatesForSeed` seeds only on `(seed, weather stream)` (`weather.ts:228-260`); regime multiplier is applied afterward in `applyClimateRegimeState` (`weather.ts:1401-1455`, precip at `:1438`).
**Why it blocks:** A "wet" regime increases amounts but not the probability or length of wet runs, so stage 4's spell-sequencing read and the regime label can disagree; the agent's wet/dry planning is only half-driven by the regime.
**Fix:** Derive `pWet` from a regime-conditioned `wetProbability(season, previousDayWet, regime)` and test realized wet-day fraction against `wetDayStationaryProbability`.

### M-3 (Medium) — Provisional Markov convention and undocumented forecast band
**Evidence:** `WET_DRY_MARKOV` interpretation is flagged "provisional ... flagged for source confirmation" (`calibrated-weather.ts:131-148`); `get_weather_forecast` returns point/confidence but not `band`, `wetStreakDays`, `dryStreakDays` (`registry/observe.ts:461-480`, `weather.ts:553-581`).
**Why it blocks:** An agent cannot reason about which Gamma band is active or verify spell coherence from the tool output.
**Fix:** Resolve the transition convention and add `band`/streak fields to the forecast response and `buildObservation`.

### M-4 (Medium) — No profitability proof; example seed loses money
**Evidence:** `docs/reference/scripted-year-baseline.json:16-21` seed 1 `profitCents: -470673, profitable: false`; `ENVIRONMENTAL_LENSES` (`lifecycle-drivers-environmental.ts:6-12`) omits any rainfall-regime lens.
**Why it blocks:** No fixed-seed year demonstrates that reading/using the regime pays.
**Fix:** Add a regime counterfactual driver and publish a profitable seed for the lens.

### L-1 (Low) — Stale `get_climate` description
**Evidence:** `src/farmbench/tools/registry/advanced-systems.ts:1674-1676` says the tool returns an empty regime in "neutral year zero", while `createClimateSystem` (`weather.ts:944`) now sets a real regime.
**Why it blocks:** The agent may ignore a live regime signal based on the tool description.
**Fix:** Update the description to match live behavior.

## Resolved since the prior audit

- **Calibrated precipitation was test-only; now live.** `AMES_ANCHOR`, `WET_DRY_MARKOV`, `PRECIPITATION_GAMMA`, `wetProbability`, `gammaPrecipMm` and `coherentRegimeSequence` are imported and consumed by `weather.ts:14-34`, `:228-260`, `:337-353`, `:759-779`.
- **Year 0 forced neutral; now real.** `createClimateSystem` / `advanceClimateState` (`weather.ts:890-980`) install a catalog-backed regime; `get_climate` publishes it (`advanced-systems.ts:1670`).
- **`forecastWeather.ts` absent; now reachable.** `forecastWeatherWithConfidence` is in `weather.ts:553` and exposed by `get_weather_forecast` (`registry/observe.ts:421-464`).
- **No perception; now present.** `buildObservation` exposes regime, wet day, `pWetTomorrow`, `amesAnchorGapMm` (`observe-views.ts:1000-1066`).

## Recommended fix order

1. H-1 (correct anchor-gap computation) — the central "realized vs anchor" stage.
2. M-1 (wire a season-scale regime/anchor read tool).
3. M-2 (regime-conditioned spell probability).
4. M-3 (confirm Markov convention; enrich forecast output).
5. M-4 (counterfactual profit proof).
6. L-1 (description cleanup).
