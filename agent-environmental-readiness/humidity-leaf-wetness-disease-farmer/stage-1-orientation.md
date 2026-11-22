# Stage 1 — Orientation

The agent's first question is whether the world exposes the signal it trades on: humidity, rainfall, and a leaf-wetness or infection-pressure indicator. The generic orientation tools are healthy, but none of them surfaces any humidity or disease-wetness state — humidity must be pulled from a forecast endpoint, and leaf wetness only appears as an advisory number inside a paid scouting result.

## What works

- `get_field_status` is a live, phase-agnostic read (`src/farmbench/tools/registry/observability.ts:91-140`, rows at `:158-195`). It returns `fieldId`, `acres`, `trafficable`, `soilWaterMm`, `soilTempC`, texture/NPK/pH, `gddAccrued`, crop `id`/`stage`, `blightPressure`, and `cropQuality`. `FieldObservation` (`src/farmbench/engine/observe.ts:173-190`) and `get_fields` (`tools/registry/observe.ts:278`) expose the same soil/stand view. [[lat.md/tool-catalog#Tool catalog#Observation and memory]]
- `get_weather_forecast` is registered (`tools/registry/observe.ts:412-480`) and genuinely returns humidity: `forecastWeatherWithConfidence` includes `point.relativeHumidityPct` and a `confidence.relativeHumidityPct` interval (`weather.ts:280-284`, `:298`, `:310-314`). Sensors tighten the bands (`:448-481`). So an agent *can* read tomorrow's RH through a tool. [[lat.md/weather#Weather and climate#Forecasts]]
- `get_climate` is live and read-only (`tools/registry/advanced-systems.ts:1614-1645`) and returns the active regime, bounded history, catalog definition, and last update. It is a multi-year context read, not a weather read.
- `scout_field` is available in all phases (`tools/registry/field-work.ts:441-446`) and returns an `epidemiology` block (`field-work.ts:526-539`, `:659`) containing `leafWetnessHours`, degree-days, action threshold, and a treatment decision — the only tool-advertised wetness signal. [[lat.md/precision-agronomy#Precision agronomy#Scouting]]
- `get_observation` (`tools/registry/observe.ts:251`) publishes work orders, alerts, deadlines, notices, opportunities, and a 14-day cash view (`observe.ts#buildObservation`; [[lat.md/tools#Agent tools#Observations]]).

## What is broken or missing for an AI agent

- **No humidity or leaf-wetness field in any orientation read.** `FieldObservation` (`observe.ts:173-190`) and the `get_field_status` rows (`observability.ts:158-195`) have soil water and temperature but no `relativeHumidityPct`, `leafWetnessHours`, `infectionPressure`, or `rainMmLast24h`. A full text search of `observe.ts` for humidity/wetness/infection returns nothing; `buildObservation` has no weather section at all.
- **`get_climate` carries no weather.** Its `data` is `{regime, history, definition, lastUpdateYearIndex, lastUpdateDay}` (`advanced-systems.ts:1632-1641`). The section-3 prompt's "does the agent see humidity, rainfall, and leaf-wetness or infection-pressure indicators via `get_climate`?" is answered **no**.
- **The only wetness readout is paywalled and incomplete.** `scout_field` charges a fee and owner hours, reports `leafWetnessHours` computed with neutral humidity (see [stage 3](stage-3-leaf-wetness.md)), and never reports infection pressure. It publishes `pressure` derived from a seed hash, not from wetness (`field-work.ts:603-610`).
- **No disease alert.** `buildObservation` assembles ~30 alert sources (`observe.ts:885-969`) including `greenhouseAlerts` (high under-cover humidity at `greenhouse-climate.ts:270-277`) but nothing for field humidity, leaf wetness, or infection pressure. The agent gets no prompt-level nudge that a wetness window has opened.
- **Schema fallbacks don't help.** `input-schema-fallbacks.json` exposes `days`/`field_id` for `get_weather_forecast`, `fieldId`/`include_zones` for `get_field_status`, and field/mode/setpoint for `manage_greenhouse`; `get_climate` has no fallback entry at all (`input-schema-fallbacks.ts:11-13,105-115`). There is no missing argument to supply — the missing thing is output data. [[lat.md/tool-domains#Tool domains#Schema fallbacks]]

## How to fix

- Add `relativeHumidityPct`, `leafWetnessHours`, `infectionPressure`, and `rainMmLast24h` to `FieldObservation` (`observe.ts:173-190`) and to the `get_field_status` rows (`observability.ts:158-195`), populated from `weatherForRunDay` + the wetness accumulator in [stage 3](stage-3-leaf-wetness.md).
- Add a `fieldDiseaseAlerts()` source to `buildObservation` (`observe.ts:936-969`) that fires when wetness hours cross a profile threshold on a susceptible stand, with `enablingTool: 'scout_field'` / `'spray_field'`.
- Extend `get_climate` (`advanced-systems.ts:1614-1645`) or add a `get_field_weather` read that returns today's observed humidity and rain alongside the regime, so the agent can compare observed vs forecast.

## Evidence

Source-verified: `observability.ts:91-140,158-195`; `observe.ts:173-190,251,278,412-480,885-969`; `advanced-systems.ts:1614-1645`; `field-work.ts:441-446,526-539,603-610,659`; `weather.ts:280-284,289-316`; `greenhouse-climate.ts:270-277`; `input-schema-fallbacks.ts:11-13,105-115` and `input-schema-fallbacks.json`. Runtime dispatcher probe unavailable (environment EIO); see folder README.
