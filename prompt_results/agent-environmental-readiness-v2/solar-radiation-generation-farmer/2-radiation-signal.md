# Stage 2 - Radiation signal

Question: does sunlight vary by day, and is the forecast usable?

Evidence class: source-verified. Runtime: not re-probed.

## What works

- **`DailyWeather.solarMj` is a real per-day value.** `DailyWeather` (`src/farmbench/engine/weather.ts:60-90`) carries `solarMj` (line 66); `dailyWeather` derives it from a clear-sky curve, a cloud factor and precipitation (`src/farmbench/engine/weather.ts:414-423`), floored at 2 MJ/m2. It is validated with the rest of the day by `validateDailyWeather` (`src/farmbench/engine/weather.ts:527`).
- **The season varies.** Cloud cover from wet days and a seeded uniform draw (`weather.ts:414-423`), plus the annual sine of the clear-sky curve, give day-to-day and seasonal variation; the annual mean is normalized through `CLOUD_FACTOR_MEAN` so it matches the Ames anchor (`src/farmbench/engine/calibrated-weather.ts:18-48`).
- **Forecasts exist with uncertainty.** `forecastWeather` perturbs truth with horizon-scaled noise and floors solar at 1 (`src/farmbench/engine/weather.ts:620-651`); `forecastWeatherWithConfidence` publishes p10/p50/p90 bands for `solarMj` (`src/farmbench/engine/weather.ts:655-681`, band at 671-676). Error scale is `0.05 + 0.12 * horizonDays` (`forecastErrorScale`), so a 0-day forecast is nearly exact and a 7-day forecast is noisy.
- **Settlement reads the same regime-aware signal as observation.** `regimeWeatherForDay` in `src/farmbench/tools/registry/diversification.ts:61-75` calls `weatherForRunDay`, which delegates to `weatherForStateRead` (`src/farmbench/engine/weather.ts:1974-1986,2035-2066`).

## What is broken or missing

1. **The forecast has no consumer in the energy decision.** Settlement sums realized weather for the whole year (`src/farmbench/tools/registry/diversification.ts:270-273`) and conversion does not read any weather. Nothing compares forecast radiation with the anchor before committing capital, and no tool prices a forecast-driven decision. SR-05.
2. **Settlement reads future days.** Because `energySeasonSolarMjTotal(365, day => observedWeather(day)?.solarMj)` iterates days 1..365 regardless of the current day (`src/farmbench/engine/diversified-enterprises.ts:825-838`), the agent settling on day 1 is reading weather it has not experienced yet - a perfect-hindsight sum. SR-05.
3. **Silent fallback.** `regimeWeatherForDay` catches any resolver error and returns `undefined` (`src/farmbench/tools/registry/diversification.ts:67-74`); `energySeasonSolarMjTotal` then substitutes the clear-sky fallback per day (`src/farmbench/engine/diversified-enterprises.ts:830-837`) without telling the caller. The settlement data does not disclose that the fallback was used. SR-09.
4. **Solar is farm-wide, not per site.** One daily series (one farm weather) drives every energy site; the per-site capacity and performance ratio are the only site-specific inputs (`src/farmbench/engine/diversified-enterprises.ts:896-906`). Panel orientation, shading and location are not modelled. Acceptable for scope, but it means siting has no solar effect.

## Fixes

- Use the forecast band in an explicit "commit capital today" advisory: e.g. `get_enterprise_status.energyWeather` should include the 7-day `solarMj` p10/p50/p90 and the season-to-date realized sum, so the agent can compare with `AMES_ANCHOR.solarMjPerM2PerDay`.
- Sum only elapsed days (or prorate) in settlement so the call day matters - see SR-01 in [5-settlement.md](5-settlement.md).
- Publish `weatherSource: 'state' | 'clear_sky_fallback'` and the number of fallback days in the settlement result.
- Document the farm-wide radiation assumption in the tool description, or add a per-site solar exposure factor.
