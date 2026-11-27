# Stage 1 — Orientation

Do `buildObservation` and the reads surface forecast intervals, forecast tools and the submission schema?

## What works

- `buildObservation` uses `forecastWeatherWithConfidence` directly: live callers at `src/farmbench/engine/observe-views.ts:1966` and `src/farmbench/engine/observe-alerts.ts:1161,1190,1800`; the read tool wrapper is `src/farmbench/tools/registry/observe.ts:518`. **[source-verified]**
- Forecast submissions and calibration are readable via `get_value_of_information` (`src/farmbench/tools/registry/info-value.ts:68`) and `get_forecast_calibration` (`src/farmbench/tools/registry/info-economy.ts:1183`, phase `'*'`). **[source-verified]**
- `providerToolsForSession` (`src/farmbench/providers/prompt.ts:734`) publishes native schemas for all phase-available tools, including `submit_forecast`. **[source-verified]**

## What is broken / missing

- The native schema for `submit_forecast` is generated (`info-economy.ts` has no `inputSchema`), and `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` (line 881) does not include `variable`, `value`, `subjectId`, `subject_id`, `targetDay` or `forecastValue` in `COMMON_TOOL_ARG_KEYS` (678) or any per-tool entry. With `additionalProperties: false` (`src/farmbench/tools/registry.ts#fallbackInputSchema:263`), the schema the agent is shown cannot express a forecast. **[source-verified]**
- `Available tools:` is a prompt line (`src/farmbench/providers/prompt.ts:447`), not a `get_observation` payload field (`registry/observe.ts:309-322`). **[source-verified]**

## Fix

Add a `submit_forecast` entry to `TOOL_ARG_KEYS_BY_NAME` in `input-schema-fallbacks.ts` (or a hand-written `inputSchema` in `info-economy.ts`) covering `variable`, `value`, `subjectId`, `subject_id`, `targetDay`, `target_year`, `horizonDays`, `p10`, `p90`.
