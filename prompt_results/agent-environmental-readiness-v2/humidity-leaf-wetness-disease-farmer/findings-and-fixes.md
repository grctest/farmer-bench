# Findings and fixes - humidity, leaf wetness, disease

Severity-ranked, source-verified unless labelled otherwise. No runtime probe.

## Medium

### M1. Infection pressure is only published after settlement folds it into quality

- Evidence: `src/farmbench/engine/crop-zones.ts#cropWeatherStress` computes
  `infectionPressure` inside the agronomy tick; `agronomy.ts` writes it to the
  stand telemetry (lines 1980-1982) after the quality fold, and
  `pestForecastAlerts` is the only forward signal. The prompt's High caveat
  records the post-settlement derivation.
- Impact: the agent sees pressure when it is already priced into the stand.
- Fix: project the next 1-3 days of wetness/pressure from the bounded forecast
  (`forecastWeatherWithConfidence` + `leafWetnessHours` +
  `diseaseInfectionPressure`) in field status, labelled advisory, with
  `spray_field` as the enabling tool.

### M2. Leaf wetness is daily but consumed four times per day

- Evidence: `leafWetnessHours` is computed from the day's precip/tMin/tMax/RH
  in `cropWeatherStress` on every agronomy tick (four per day).
- Impact: wetness-driven pressure is effectively a daily value applied per
  phase; the disease curve is not phase-weighted and the same wetness can drive
  four pressure samples.
- Fix: compute wetness once per day (cache on the stand/day) and scale the
  per-phase pressure by elapsed time, or make the wetness itself phase-aware
  from the quarter-day precipitation.

## Low

### L1. Dew model ignores wind and cloud

- Evidence: `leafWetnessHours` uses only precip, tMin/tMax and humidity.
- Fix: reduce dew hours with the day's `windMs` and cloud (solar) term.

### L2. Humidity has no day-to-day persistence

- Evidence: `relativeHumidityForDay` draws an independent +-8 anomaly.
- Fix: use a bounded AR(1) or the wet-state Markov day to correlate anomalies.

### L3. Inoculum is a history-count proxy

- Evidence: `crop-zones.ts` uses
  `min(1, fieldHistory.filter(rec => rec.cropId === stand.cropId).length / 3)`.
- Fix: derive inoculum from prior-season disease records or residue, and disclose the proxy.

### L4. Greenhouse exchange ignores the climate regime

- Evidence: `greenhouseDiseaseFactorForDay` calls `dailyWeather(seed, day)` with
  no regime.
- Fix: use `weatherForRunDay` with the persisted climate.

## Checked and working

- Humidity is non-neutral and variable, distinct from the 65% fallback.
- Leaf wetness is a continuous rain-vs-dew function, consumed in the live tick.
- Infection pressure is bounded and profile-stage-aware, halved by a recent
  fungicide.
- Scouting and fungicide are real, priced, state-mutating tools, and the spray
  threshold requires fresh matching scouting.
- Greenhouse humidity drives its own disease factor with mode-dependent outside
  exchange.
