# Stage 5 — Submission

Can an agent actually submit and score a price forecast from the public tool surface under `--seed 1`?

## What works

- Handler-level support is complete: `submit_forecast` (`src/farmbench/tools/registry/info-economy.ts:1021-1177`) accepts `variable` (or infers it from `subject`), validates a `price` subject against `isPriceForecastSubject`, builds a `ForecastSubmission` with `subjectId`, persists it into `info.forecastSubmissions` and `state.forecasts`, returns the submission and a calibration report. **[source-verified]**
- The tool is phase `'*'`, so no phase gate blocks it. **[source-verified]**

## What is broken / missing

- The **generated schema blocks the call**. `info-economy.ts` declares no `inputSchema` for any tool (verified by direct search); `src/farmbench/tools/registry.ts#fallbackInputSchema:256-268` builds a closed `additionalProperties: false` schema from `fallbackArgKeysFor('submit_forecast')`. `input-schema-fallbacks.ts` contains no `variable`, `value`, `subjectId`, `subject`, `targetDay`, `target_year` or `forecastValue` keys; `horizonDays` is present at line 800 but the other handler arguments are not. A native call carrying the handler's documented arguments fails `validateToolArgs` with `VALIDATION_ERROR` before `invoke`. **[source-verified]**
- No runtime probe was run (`bun` unavailable), so this conclusion is source/caller-chain based, not observed via CLI. **[environment-verified]**

## Fix

Register the forecast arguments in `TOOL_ARG_KEYS_BY_NAME` in `input-schema-fallbacks.ts` (which propagates to both `inputSchema` and `validationInputSchema`) or declare a hand-written schema on `submit_forecast` in `info-economy.ts`.
