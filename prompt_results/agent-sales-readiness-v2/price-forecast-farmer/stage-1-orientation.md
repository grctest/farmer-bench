# Stage 1 — Orientation

WORKS for submission/calibration tools; perception is a count, not the content..

## What works

- `submit_forecast` and `get_forecast_calibration` are registered through `info-economy.ts`; `get_value_of_information` through `info-value.ts:34-68`; both registries are imported in `tools/registry.ts:135-137`.
- `buildObservation` projects forecast subjects/count/spread with `enablingTool: get_forecast_calibration` (`observe.ts:140-148,572-577,2540-2551`), and pending advice signalRefs at `:2395-2415`.
- Generated schema expresses `p10`/`p90` via `ENV_READINESS_HANDLER_ARG_KEYS` (`input-schema-fallbacks.ts:831-832,604-608`).

## What is broken or missing for an AI agent

- Observation exposes only subjects/count/spread — not the submitted price value or its bounds; the agent cannot recall its own forecast without an exact tool call.
- `forecastSubjects`/`forecastCount` are only attached under `marketReport` when market rhythm is enabled (`observe.ts:2541-2551`), so a plain run may not see them.

## How to fix

- Project the latest price submission (value, p10, p90, target day) into `Observation.forecast` unconditionally.

## Evidence

- Source-verified: `observe.ts:140-148,572-577,2395-2415,2540-2551`; `input-schema-fallbacks.ts:831-832`; `registry.ts:135-137`.

Lens: Documented price forecasts with intervals and forecast-driven selling versus weather-only forecast variables.

Persona: Seed-1 agent submitting price forecasts with intervals, reading calibration and selling early or late on the forecast.
