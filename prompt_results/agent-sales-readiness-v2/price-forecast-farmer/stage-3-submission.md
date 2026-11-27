# Stage 3 — Submission

`submit_forecast` accepts a price value, a crop subject and optional `p10`/`p90` bounds, validates them, persists the submission and returns calibration. The persistence path is live; the published schema cannot express the interval, so a native tool caller following generated schemas cannot submit bounds.

## What works

- The handler parses `variable`, `subjectId`/`cropId`, target day/year, `value`, and `p10`/`p90`, rejecting non-finite or inverted bounds (`src/farmbench/tools/registry/info-economy.ts:1027-1113`). It builds the record through `createForecastSubmission` and attaches valid bounds (`:1115-1132`).
- Submissions are capped at `FORECAST_SUBMISSION_LIMIT = 500` and written to both `info.forecastSubmissions` and `state.forecasts` (`info-economy.ts:1140-1161`; `src/farmbench/engine/marketing-plan.ts:35`).
- The response includes the submission and a calibration report (`:1162-1175`), and the seed is `context.seed` with a documented `'farmbench'` default (`:1144-1145`). [[lat.md/validity#Publication gates]]

## What is broken or missing for an AI agent

- `src/farmbench/tools/input-schema-fallbacks.json` key `tools.submit_forecast` lists `variable`, `value`, `subjectId`, `targetDay`, `targetYearIndex`, `horizonDays` — but **no `p10`/`p90`** (parsed from the committed JSON). The handler accepts the keys, but a schema-driven caller cannot emit them. [[lat.md/tool-domains#Schema fallbacks]]
- The engine constructor also omits the bounds (Stage 2), so there is no single place that owns interval validation.
- `tools.sell_spot` in the same JSON still lists `priceCents`, which its handler rejects (Stage 7): the generated schema surface is inconsistent with actual handler contracts across this lens.

## How to fix

Add `p10`/`p90` to `V3_HANDLER_ARG_KEYS` (`src/farmbench/tools/input-schema-fallbacks.ts`) and regenerate `input-schema-fallbacks.json`; move bound validation into `createForecastSubmission`; add a schema-contract test asserting that every handler-read argument is expressible and every advertised price key is honoured or deny-listed.

## Evidence

- `src/farmbench/tools/registry/info-economy.ts:1027-1113,1115-1161,1162-1175`; `src/farmbench/engine/marketing-plan.ts:35,299-367`.
- `src/farmbench/tools/input-schema-fallbacks.json` key `tools.submit_forecast` (parsed: no `p10`/`p90`), key `tools.sell_spot` (contains `priceCents`); `src/farmbench/tools/input-schema-fallbacks.ts:424-425`.
- Probe unavailable; schema content parsed from the committed artifact, not from a runtime call.
