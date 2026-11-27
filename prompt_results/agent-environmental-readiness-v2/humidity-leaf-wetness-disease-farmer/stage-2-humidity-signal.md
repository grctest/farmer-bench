# Stage 2 — Humidity signal

See [README.md](README.md). This stage asks whether the daily record carries a real relative humidity distinct from a neutral default that drives wetness.

## What works

- `weather.ts#relativeHumidityForDay` (`:413-443`) derives RH from a seeded `humidity` RNG coordinate with a wet-day bump and anomaly, bounded 30–98; `NEUTRAL_RELATIVE_HUMIDITY_PCT = 65` (`:90`) is only a drydown reference validated by `validateRelativeHumidityPct`.
- `dailyWeather` always writes `relativeHumidityPct` (`:389-393`), and `fieldWeather` preserves it (`:612-680`, spread of `...weather`) so field-local weather carries the real value.
- A seed-1 pure-function probe: RH ranges **46.6–86.8%** across 365 days, with only **2** days equal to the neutral 65 — the signal is genuinely variable, not forced neutral. [[lat.md/weather#Daily weather]]
- Forecasts include a humidity point and confidence band (`weather.ts#forecastWeatherWithConfidence`; `registry/observe.ts` forecast data).

## What is broken / missing for an agent

- `pests.ts#leafWetnessHours` still uses a duplicated literal `?? NEUTRAL_RELATIVE_HUMIDITY_PCT`-equivalent 65 at `pests.ts:250` (`input.humidityPct ?? NEUTRAL_RELATIVE_HUMIDITY_PCT` via import — verify import present) rather than a single shared constant; harmless in the live path because `crop-zones.ts:1323-1324` always passes real RH, but a maintenance hazard for other callers.
- The RH generator is provisional (`weather.ts:406-412` docstring), pending external review — not a runtime gap but a calibration caveat.

## How to fix

- Keep a single source for the neutral constant by importing `NEUTRAL_RELATIVE_HUMIDITY_PCT` into `pests.ts` (if not already) and removing any literal 65 fallback.
- Document the RH calibration band in [[lat.md/weather]] once the provisional model is reviewed.
