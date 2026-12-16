# Stage 2 - Humidity signal

## What works (source-verified)

- `relativeHumidityForDay(seed, day, {tMinC, tMaxC, precipMm})` is a genuine
  function of the day's weather and a seeded anomaly:
  `78 - diurnalRange*1.2 - max(0, meanC-20)*1.5 + (rain ? 12 : 0) + anomaly(+-8)`,
  clamped to 30-98 and rounded to 0.1. It validates its inputs.
- `dailyWeather` fills `relativeHumidityPct` from it, so the record is never
  the neutral default in a normal run.
- `NEUTRAL_RELATIVE_HUMIDITY_PCT = 65` is used only as a fallback when a
  caller omits humidity (`leafWetnessHours` default, greenhouse day blend).

## Gaps for an agent

- Humidity is drawn independently each day (white noise), with no persistence,
  so wet and dry spells do not carry humidity coherently - a disease-favorable
  stretch can be broken by a single low draw (Low).
- No saturation/vapour-pressure-deficit readout is published beside humidity;
  VPD matters for drying and disease and is only computed for drydown
  (Low).

## Verdict

**Functional**: non-neutral, variable, weather-driven humidity.
