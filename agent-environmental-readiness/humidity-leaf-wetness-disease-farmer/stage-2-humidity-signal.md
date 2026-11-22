# Stage 2 — Humidity signal

The daily record does carry a real relative humidity distinct from the neutral default, and it is variable. This part of the chain works. The failure is one step downstream: every disease-related consumer either ignores the field or substitutes the neutral 65% constant.

## What works

- `DailyWeather.relativeHumidityPct` is a required field of the daily record (`src/farmbench/engine/weather.ts:24-41`), documented as a deterministic generator output pending M13-10 review. [[lat.md/weather#Weather and climate#Daily weather]]
- `relativeHumidityForDay` (`weather.ts:157-188`) computes `78 − diurnalRange*1.2 − max(0, meanC−20)*1.5 + (precipMm>0 ? 12 : 0) + anomaly`, with `anomaly = (uniform(seed,'weather',day,'humidity',0) − 0.5) * 16` (`:180`), then clamps to 30–98 and rounds to 0.1 (`:187`). It is therefore non-neutral and seed/day variable — wet days get a +12 bump, hot dry days are depressed. The dedicated `humidity` RNG coordinate keeps temperature/precipitation draws bit-identical.
- `dailyWeather` writes it into every generated day (`weather.ts:133-147`, call at `:142-146`); `validateDailyWeather` rejects out-of-range RH via `validateRelativeHumidityPct` (`:190-193`, `:229`).
- `NEUTRAL_RELATIVE_HUMIDITY_PCT = 65` (`weather.ts:44`) exists only as a fallback for legacy hand-built weather days; the generated 365-day path never needs it.
- Humidity propagates through `fieldWeather`: the function takes a `DailyWeather` and returns `{...weather, ...}` with only temperature/precip adjusted (`weather.ts:348-394`, spread at `:386`). So a field-local weather value still has `relativeHumidityPct`.
- Forecasts carry observed-style humidity with uncertainty (`forecastWeatherWithConfidence`, `weather.ts:289-316`; humidity noise `:267-284` and band `:310-314`) and `get_weather_forecast` exposes it (stage 1).

## What is broken or missing for an AI agent

- **The signal is dropped at the disease boundary.** `leafWetnessHours` accepts an optional `humidityPct` (`pests.ts:228-233`) and uses it in the dew term (`pests.ts:249-251`), but both production callers omit it: `pestDailyGrowth` (`pests.ts:454-458`) and `pestEpidemiologyAdvice` (`tools/registry/field-work.ts:1423-1427`). The literal `?? 65` at `pests.ts:249` is the neutral default, not the imported `NEUTRAL_RELATIVE_HUMIDITY_PCT` — so the real daily RH never influences wetness. [[lat.md/precision-agronomy#Precision agronomy#Pest pressure]]
- **No observer exposes "today's observed humidity" as a first-class read.** The agent sees forecast humidity via `get_weather_forecast`, but `get_field_status` / `get_climate` / `buildObservation` expose none (stage 1), and `scout_field` reports leaf-wetness hours without the RH that produced them.
- **Humidity is only consumed by non-disease economics in production.** Trace of all `relativeHumidityPct` consumers: harvest drydown (`crop-completion.ts:390-401`, `harvest-moisture.ts:126-160`), forage curing (`forage.ts:226,275`), honey grading (`apiary-quality.ts:118-148`), and validation/forecast plumbing (`weather.ts:229,280-310`). None of these is infection pressure.

## How to fix

- Pass the field's real RH at every wetness call: `humidityPct: input.weather.relativeHumidityPct` in `pestEpidemiologyAdvice` (`field-work.ts:1423-1427`) and add a `humidityPct` input to `pestDailyGrowth` (`pests.ts:427-435`) supplied by the agronomy tick's `localWeather`.
- Replace the `?? 65` literal at `pests.ts:249` with `NEUTRAL_RELATIVE_HUMIDITY_PCT` imported from `weather.ts`, so one constant governs the fallback everywhere.
- Add the observed RH to `FieldObservation` / `get_field_status` (stage 1) so the agent can verify that the model's wetness number matches the weather it reads.

## Evidence

Source-verified: `weather.ts:24-44,103-148,157-193,229,267-316,348-394`; `pests.ts:228-253,427-472`; `field-work.ts:1423-1427`; `crop-completion.ts:390-401`; `harvest-moisture.ts:126-160`; `forage.ts:226,275`; `apiary-quality.ts:118-148`. Runtime probe unavailable (environment EIO); see folder README.
