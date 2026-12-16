# Findings and fixes

Severity-ranked, all source-verified (no runtime probe was run).

## F1 — MEDIUM: duplicate forecast ids after the 500-record cap

- Where: `src/farmbench/tools/registry/info-economy.ts` `submit_forecast` builds `id: \`FC-${year}-${day}-${(info.forecastSubmissions?.length ?? 0) + 1}\`` (line ~1291), then slices both `forecastSubmissions` and `state.forecasts` to `FORECAST_SUBMISSION_LIMIT` (500, `src/farmbench/engine/marketing-plan.ts` line 41).
- Why it matters: at the cap the length stays 500, so every further submission gets suffix 501 and duplicates an existing id in state and in `ForecastErrorRecord.id`, corrupting per-submission attribution in the calibration report.
- Fix: allocate from the highest existing numeric suffix (like `src/farmbench/core/ids.ts#nextSequenceAfter`) or persist a submission high-water mark; never derive an id from array length.

## F2 — MEDIUM: two exported `ForecastVariable` types with different members

- Where: `src/farmbench/engine/info-state.ts#ForecastVariable` (includes `price`) and `src/farmbench/engine/weather.ts#ForecastVariable` (`keyof WeatherForecast['confidence']`). Both reach the public engine barrel (`src/farmbench/public/engine.ts` lines ~263 and ~490 region).
- Why it matters: an importer can take the weather-only union and lose the price member (or vice versa); a shared name across modules is a silent type hazard even though the live submission path imports the correct one from `marketing-plan.ts`.
- Fix: rename one (e.g. `WeatherForecastVariable` in `weather.ts`), or define one union in a leaf module and re-export it from both.

## F3 — MEDIUM: weather forecast verification ignores the run's climate regime

- Where: `src/farmbench/engine/marketing-plan.ts#forecastCalibrationReport` calls `weatherForRunDay({ seed, yearIndex, day })` with no `climate` (lines ~490–500); `forecastIntervalCoverageAllVariables` has the same optional parameter and its live callers pass none (`info-economy.ts` lines ~1315, ~1376; `info-value.ts` line ~152).
- Why it matters: the executed weather uses the persisted regime (`src/farmbench/engine/weather.ts#weatherForStateRead`), so forecasts are scored against a different sequence than the run experienced; skill metrics are wrong in drought/wet/heat/cool years.
- Fix: thread `state.climate` (and the catalog when needed) into every calibration call, exactly as the observation and agronomy paths do.

## F4 — LOW: weather scoring branch is not exhaustive

- Where: `forecastCalibrationReport` maps `tMaxC`/`tMinC`/`precipMm` explicitly and scores every other non-price variable as rain probability (`weather.precipMm > 0 ? 100 : 0`).
- Fix: switch exhaustively over a single shared union and throw on an unhandled variable, so a new variable cannot silently inherit rain semantics.

## F5 — LOW: forecast skill has no engine consequence

- Where: `forecastSubmissions`/`ForecastRecordState` are read only by `submit_forecast`, `get_forecast_calibration`, `info-value.ts` and observation; `evaluateMarketingPlan` ignores them.
- Fix: if skill is meant to matter, feed it into the marketing-plan grade or an advisory standing; otherwise state explicitly in the docs that it is a self-assessment readout.

## F6 — LOW: `ForecastInterval.variable` is optional though always supplied live

- Where: `src/farmbench/engine/weather.ts#ForecastInterval` and `#forecastInterval` (lines 180–186, 1751–1775).
- Fix: make `variable` required or fill it from the confidence-map key at construction.

## Suspected seam verdict

The suspected seam ("price forecast may be submitted through the wrong type or scored without a realized close") is **not confirmed**: the submission path imports the price-inclusive union, requires a crop subject, and the calibration/coverage paths resolve recorded closes (3650-day retention covers the horizon). The real defects are F1–F3.
