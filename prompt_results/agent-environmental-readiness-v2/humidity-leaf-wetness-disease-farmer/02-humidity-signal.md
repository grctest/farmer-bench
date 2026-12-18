# Stage 2 - Humidity signal

## What works (source-verified)

- `src/farmbench/engine/weather.ts#relativeHumidityForDay(seed, day, {tMinC, tMaxC, precipMm})`
  is a genuine function of the day's weather and a seeded anomaly:
  `78 - diurnalRange*1.2 - max(0, meanC-20)*1.5 + (rain ? 12 : 0) + anomaly(+-8)`,
  clamped to 30-98 and rounded to 0.1 (lines 517-548). It validates its inputs.
- `dailyWeather` fills `relativeHumidityPct` from it (lines 493-497), and
  `applyClimateRegime` recomputes humidity from the regime-shifted
  temperature and precipitation when a seed is supplied (lines 1446-1453), so
  the live `weatherForRunDay` path is regime-aware.
- Forecasts perturb humidity with horizon-scaled noise and clamp 0-100
  (`weather.ts#forecastWeather`, lines 666-683); the observation publishes the
  central-80 band (`observe-alerts.ts#publishedForecastBand`).
- `NEUTRAL_RELATIVE_HUMIDITY_PCT = 65` is the documented fallback only
  (`weather.ts`, line 138; used by `leafWetnessHours` and
  `harvest-moisture.ts`, not as the normal daily value).

## Gaps for an agent

- Humidity is drawn independently each day (white-noise anomaly), with no
  persistence, so wet and dry spells do not carry humidity coherently - a
  disease-favourable stretch can be broken by a single low draw (L2).
- No saturation/vapour-pressure-deficit readout is published beside humidity;
  VPD is only computed inside `harvest-moisture.ts#vaporPressureDeficitKpa`
  (L2).
- `weather.ts#fieldWeather` adjusts temperature and rain per field but leaves
  `relativeHumidityPct` regional (N13), so every field shares one humidity
  while leaf wetness uses field-local temperature.
- Direct `dailyWeather` callers (greenhouse, storage aeration, harvest) skip
  the regime re-derivation and see pre-regime humidity (L4).

## Verdict

**Functional**: non-neutral, variable, weather-driven humidity on the main
path; persistence, VPD and field-localisation are missing.
