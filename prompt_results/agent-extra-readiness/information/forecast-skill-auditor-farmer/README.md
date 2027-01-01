# The forecast-skill-auditor farmer — audit

Prompt: `prompts/extra-prompts/information/08-forecast-skill-auditor-farmer.md`
Audited: 2026-12-28 against the current `src/` and `lat.md/` tree, fixed seed `1`.

Lens: whether forecast intervals and forecast skill scoring are live, observable and correct
for an agent playing a 365-day season through the public tool surface — including price
forecasts.

## Current verdict (post-fix, 2026-12-30)

**All findings implemented and verified.**

Every defect flagged by the 2026-12-28 audit (F-01 through F-10) has been fixed in the current
tree and covered by regression tests and re-run probes. The forecast submission → calibration
loop is live end-to-end on `--seed 1`; regional forecasts, calibration and interval coverage now
share one regime-aware truth basis (the run's `state.climate`), `get_forecast_calibration` accepts
`includeErrors`, `mixedUnits` reflects distinct units, `submit_forecast` reports a correct pending
count, the free-tier forecast bands preserve `ForecastInterval.variable`, the observation names
`submit_forecast`, the weather-only type is renamed, and forecast ids cannot collide after
pruning. See the Implementation status section in
[findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Audit verdict (2026-12-28)

**Works with defects.**

The forecast submission → calibration loop is live end-to-end on `--seed 1`:

- `get_observation` publishes 3-day banded `weather.forecastOutlook` and field `weatherOutlook`
  (all seven variables as p10/p50/p90, `central-80-band`, `advisory-forecast`,
  `settlementInput: false`) at tick 0.
- `get_weather_forecast` returns intervals that widen monotonically with horizon (4.4 → 22.8 °C
  tMax width over 1–7 days) and never invert.
- `submit_forecast` accepts weather and price (`subjectId: corn`) forecasts, persists them, and
  rejects bad subjects/bounds with structured validation errors.
- `get_forecast_calibration` scores weather variables and price: seed-1 probe shows the day-2
  corn price forecast verified at day 3 morning (`actual: 458`, `MAE: 42`) right after the
  nightly close was recorded.
- A weather forecast changes a real decision: seed 1 sugar-beet frost gate returns
  `requiresOverride: true`, `qualityRisk: 0.4` from the multi-day forecast minimum of -4 °C.
- A fixed-seed season (seed 1, to day 327 before passive bankruptcy) kept all four submitted
  forecasts and scored them (`verified: 4`, `pending: 0`, price and weather in `byVariable`).

Defects found:

1. **F-01 (High)** — Regional forecasts ignore the active climate regime. `forecastWeather`
   uses neutral `dailyWeather` when no `fieldId` is supplied while realized weather and
   calibration use `weatherForRunDay` (which applies `climateRegimeForYear`). Seed 1 year 0 is a
   `drought`; the forecast is ~-2.1 °C biased and its 80% band covers the realized day only
   ~17% of the time (vs ~83% for the neutral baseline).
2. **F-02 (Medium)** — `get_forecast_calibration` rejects its own `includeErrors` argument with
   `VALIDATION_ERROR: must NOT have additional properties`; the generated read schema drops a
   key the handler reads and the fallback JSON lists.
3. **F-03 (Medium)** — the calibration response pairs `intervalCoverage` (regime truth) with
   `legacyIntervalCoverage` (neutral truth); on seed 1 the same band scores 0 and 1.
4. **F-04 (Low)** — `mixedUnits` is "more than one variable", not mixed units.
5. **F-05 (Low)** — `submit_forecast`'s top-level `pending` is the total submission count.
6. **F-06 (Low)** — `FORECAST_SUBMISSION_LIMIT` documented as 500, implemented as 400.
7. **F-07 (Low)** — free-tier `get_weather_forecast` coarsening strips `ForecastInterval.variable`.
8. **F-08 (Low)** — `buildObservation` never names `submit_forecast`; only
   `get_value_of_information` does.
9. **F-09 (Low)** — duplicate `ForecastVariable` name (info-state price-inclusive vs weather-only).
10. **F-10 (Low)** — forecast id suffix derives from list length and can collide after pruning.

See [findings-and-fixes.md](findings-and-fixes.md) for exact file/symbol fixes.

## Evidence classes

- `source-verified` — read in the current tree with the live caller named.
- `runtime-probed` — executed via `createRun` + `createSession` + `invokeTool` on seed `1`;
  scripts and captured output are in `probes/`.
- `doc-verified` — `lat.md` anchor checked against the current docs tree.

## Report contents

- [01-orientation.md](01-orientation.md) — observation bands, forecast tools, submission schema.
- [02-weather-interval.md](02-weather-interval.md) — interval generation, horizon aging, calibration.
- [03-interval-type.md](03-interval-type.md) — `ForecastInterval` bounds and variable identity.
- [04-variable-scope.md](04-variable-scope.md) — `ForecastVariable` coverage including price.
- [05-submission.md](05-submission.md) — `submit_forecast` and price scoring on seed 1.
- [06-calibration-report.md](06-calibration-report.md) — `forecastCalibrationReport` scoring.
- [07-decision-effect.md](07-decision-effect.md) — forecast-driven work-order decisions.
- [08-evidence-settlement.md](08-evidence-settlement.md) — fixed-seed 365-day season.
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings and exact fixes.
- [verification.md](verification.md) — anchor, file and probe verification.

## Probes (seed 1)

- `probes/probe-forecast-loop.seed1.ts` → `.out` — orientation, intervals, submission, validation,
  `includeErrors` rejection.
- `probes/probe-price-calibration.seed1.ts` → `.out` — price + weather + rain submission and
  pending/close state.
- `probes/probe-price-scored.seed1.ts` → `.out` — price scored on the morning after its close.
- `probes/probe-coverage-basis.seed1.ts` → `.out` — drought-regime bias and the two coverage bases.
- `probes/probe-decision-effect.seed1.ts` → `.out` — sugar-beet frost gate from the forecast.
- `probes/probe-full-year.seed1.ts` → `.out` — 365-day season with forecasts submitted on day 1.
