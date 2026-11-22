# Stage 2 — Weather humidity

This stage asks whether relative humidity is genuinely derived from daily weather and visible to the agent. It is the one part of the persona's premise that holds cleanly: `relativeHumidityForDay` produces a seeded, weather-dependent daily value and it is stored on the daily record and projected into forecasts. The failure is one step downstream — no production consumer feeds that value into aeration.

## What works

- `relativeHumidityForDay` (`src/farmbench/engine/weather.ts#relativeHumidityForDay:157-188`) computes a deterministic daily-mean RH from the day's `tMinC`, `tMaxC` and `precipMm`: `78 − diurnalRange*1.2 − max(0, meanC−20)*1.5 + (precip>0 ? 12 : 0) + anomaly`, with the anomaly drawn on a dedicated `humidity` RNG coordinate (`uniform(seed,'weather',day,'humidity',0)`, `:180`) and the result bounded to 30–98 % (`:187`). Humidity therefore really varies with weather — hotter/drier days lower it, rain raises it — without perturbing the existing temperature/precipitation streams ([[lat.md/simulation#Determinism]]).
- `dailyWeather` calls it and stores `relativeHumidityPct` on the `DailyWeather` record (`weather.ts:133-147`, interface at `:40`); `validateDailyWeather` validates it via `validateRelativeHumidityPct` (`weather.ts:191-229`).
- `weatherForRunDay` is the day lookup ([[lat.md/weather#Daily weather]]) and `fieldWeather` carries a noisy per-field RH (`weather.ts:280-282`).
- Forecasts project the same truth: `WeatherForecast.relativeHumidityPct` is a `ForecastInterval` (`weather.ts:66`) generated at `weather.ts:310-311`, and `get_weather_forecast` returns it to the agent (stage 1). [[lat.md/weather#Forecasts]]
- `NEUTRAL_RELATIVE_HUMIDITY_PCT = 65` (`weather.ts:44`) exists as the documented drydown reference checked by `validateRelativeHumidityPct`; [[lat.md/weather#Daily weather]] describes the humidity pipeline accurately.

## What is broken or missing for an AI agent

- **No aeration caller reads the humidity signal.** The only production consumers of `DailyWeather.relativeHumidityPct` are forage curing (`src/farmbench/engine/forage.ts:226,275`), forecast generation (`weather.ts:310-311`) and field-weather noise (`weather.ts:280`). `manage_storage action=aerate` passes `numberArg(input,'relativeHumidityPct',50)` (`storage.ts:649`) — a caller/constant, never `weatherForRunDay(...).relativeHumidityPct`. The persona's "read today's RH and aerate accordingly" loop is not implemented anywhere in `src/`.
- **No ambient temperature caller either.** `airTemperatureC` defaults to `20` (`storage.ts:645`), again independent of `DailyWeather.tMinC/tMaxC`. Even if the agent supplies RH manually, the air temperature used by the EMC curve is not tied to the same day's weather.
- **Inconsistent neutral constants.** The drydown/aeration resolver falls back to `NEUTRAL_RELATIVE_HUMIDITY_PCT = 65` (`weather.ts:44`, used at `harvest-moisture.ts:207`), while `aerateGrainLot` falls back to `50` (`drying.ts:618`) and the tool supplies `50` (`storage.ts:649`). An agent that trusts the documented 65 % reference and one that trusts the tool default get different equilibrium targets.
- **The weather-coupled helpers are dead code.** `estimateFieldHarvestMoistureWithHumidityPct`, `resolveAerationHumidity` and `saturationVaporPressureKpa` (`src/farmbench/engine/harvest-moisture.ts:107-207`) are imported only by `tests/unit/engine/harvest-moisture.test.ts` and `tests/unit/engine/crop-operations.test.ts`; no production module imports them. [[lat.md/crop-operations#Valuation and moisture]] presents them as if they integrate weather into drydown, but harvest settlement never calls them.
- Runtime verification of the seeded humidity series was unavailable (`bun` binaries fail with `CouldntReadCurrentDirectory` / EIO), so the variation claim rests on source reading of `relativeHumidityForDay` rather than a seed-1 probe.

## How to fix

- In `manage_storage`'s `aerate` branch (`storage.ts:640-652`), derive `airTemperatureC` from `weatherForRunDay(seed, state.clock, ...)`, e.g. `(tMinC+tMaxC)/2`, and `relativeHumidityPct` from the same record's `relativeHumidityPct`; keep explicit caller overrides but echo the resolved source (`'weather' | 'caller' | 'default'`) in result data.
- Add a read helper such as `aerationWeatherForDay` in `src/farmbench/engine/drying.ts` (or a new `aeration.ts`) that takes `DailyWeather` and returns `{ airTemperatureC, relativeHumidityPct, equilibriumMoisturePct }`, reusing `aerationEquilibriumMoisturePct`; call it from both the tool and `buildObservation` so the agent sees the same target the engine uses.
- Unify the fallback: use `NEUTRAL_RELATIVE_HUMIDITY_PCT` in `aerateGrainLot`/`storage.ts` instead of the literal `50`, or document why bin aeration uses a different neutral reference and expose both values to the agent.
- Wire `estimateFieldHarvestMoistureWithHumidityPct` into harvest settlement (or delete it) and add a seeded assertion that a wet day's RH yields a different stored moisture than a dry day's.

## Evidence

Source-verified: `weather.ts:40,44,66,133-147,157-188,191-229,280-282,310-311`; `forage.ts:226,275`; `storage.ts:640-652`; `drying.ts:618`; `harvest-moisture.ts:107-207`; test-only imports in `tests/unit/engine/harvest-moisture.test.ts` and `tests/unit/engine/crop-operations.test.ts`. Runtime probe unavailable (environment EIO), see folder README.
