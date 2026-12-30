# 06 — Calibration report: does `forecastCalibrationReport` score all promised variables, not just weather?

Lens: `src/farmbench/engine/marketing-plan.ts#forecastCalibrationReport` and the
`get_forecast_calibration` / `get_value_of_information` reads must score every submittable
variable including price.

**Result: yes, it scores weather and price. Three defects in the read surface.**

## What is scored

`forecastCalibrationReport` (`marketing-plan.ts:466-560`):

- Weather variables: `tMaxC`, `tMinC`, `precipMm`, `rainProbability` resolved from
  `weatherForRunDay({seed, climate, yearIndex, day})`. Rain probability truth is 100 on a wet day
  and 0 otherwise; Brier score is computed only for `rainProbability`.
- Price: `isPriceForecastVariable(variable)` resolves through the passed resolver
  (`cachedPriceResolver(state.market?.closeHistory)` in both live callers). The row is skipped
  (counted pending) until a close exists for the target day.
- Per-variable `byVariable` records `verified`, `meanAbsoluteError`, `rootMeanSquaredError`,
  `bias`, `brierScore`; top-level aggregate plus `mixedUnits` and `errors`.

`forecastIntervalCoverageAllVariables` (`marketing-plan.ts:580-660`) scores
`[p10, p90]` coverage for weather (via resolvers) and price (via the same resolver). Both live
callers (`submit_forecast`, `get_forecast_calibration`, and `get_value_of_information` in
`info-value.ts`) call it.

## Seed-1 runtime evidence

`probes/probe-price-scored.seed1.out` (day 3 morning):

```json
{
  "byVariable": {
    "price": {"verified": 1, "meanAbsoluteError": 42, "rootMeanSquaredError": 42, "bias": 42},
    "tMaxC":  {"verified": 1, "meanAbsoluteError": 0.5, ...}
  },
  "intervalCoverage": {"submissions": 3, "verifiedIntervals": 2, "insideCount": 2, "coverage": 1},
  "mixedUnits": true
}
```

The report is also reachable from `get_value_of_information`
(`probes/probe-price-calibration.seed1.out` → `forecastCalibration`).

## Defects

### F-02 (Medium) — `get_forecast_calibration` rejects `includeErrors`

`includeErrors` is read by the handler (`info-economy.ts:1456`) and is listed in the generated
`input-schema-fallbacks.json` for `get_forecast_calibration`, but the provider schema drops it.
The generated read schema keeps only allowlisted keys, id keys and description words
(`src/farmbench/tools/registry.ts#readToolArgKeys`, lines 358–395); `includeErrors` is none of
those, and the tool description does not name it.

Runtime proof (`probes/probe-forecast-loop.seed1.out`):
`get_forecast_calibration { includeErrors: true }` →
`VALIDATION_ERROR: must NOT have additional properties` (path `""`). With no arguments the same
tool returns `OK`.

The effect is that an agent can never get the full error list (the default response is sliced to
10 errors at `info-economy.ts:1490`) and any client that follows the handler doc breaks.

Fix: add `includeErrors` to `READ_ARG_ALLOWLIST` or name it in the tool description, or have
`readToolArgKeys` consult `handlerArgSurfaceFor(tool.name, { strict: true })` the way
`mutationToolArgKeys` does.

### F-03 (Medium) — same response reports two different coverage numbers on two truth bases

`get_forecast_calibration` returns both:

- `intervalCoverage` (`forecastIntervalCoverageAllVariables`): weather truth via
  `weatherForRunDay` (applies `climateRegimeForYear`).
- `legacyIntervalCoverage` (`forecastIntervalCoverage(weatherSubmissions, clock, seed)`): for
  `targetYearIndex === 0` with no climate it calls `dailyWeather(seed, day)` directly
  (`engine/weather.ts:1960-1964`), ignoring the regime.

Probe `probes/probe-coverage-basis.seed1.out` submits a day-3 `tMaxC` band `[10, 11]`:

- neutral base `10.8` → inside; regime truth `12.8` → outside;
- `intervalCoverage`: `coverage: 0`; `legacyIntervalCoverage`: `coverage: 1`.

Seeds 1–50 year 0: 34 neutral, 16 non-neutral (`5 drought, 4 wet, 3 heat, 4 cool`), so this
splits roughly a third of opening seeds and most multi-year ones.

Fix: pass `state.climate` (and catalog) from the tool into both helpers and make
`forecastIntervalCoverage` always resolve via `weatherForRunDay`.

### F-04 (Low) — `mixedUnits` means "more than one variable", not "mixed units"

`mixedUnits: variables.length > 1` (`marketing-plan.ts:622`). Two weather variables in °C
(`tMaxC` + `tMinC`) set it `true`, while two crops' prices both in cents set it `false` even
though their units can differ (`cents/bu` vs `cents/lb`). Fix: derive the flag from the distinct
unit set (`toForecastRecordState` already knows each variable/subject unit).

### F-06 (Low) — doc drift on the submission cap

`lat.md/marketing-channels.md#Marketing plans` says `FORECAST_SUBMISSION_LIMIT` is **500**;
`src/farmbench/engine/marketing-plan.ts:41` is **400**. Fix the doc or the constant. (This is a
doc-verified mismatch, not a runtime failure.)

## Verdict for this stage

`forecastCalibrationReport` scores every promised variable, price included. The read surface
has one blocking argument (`includeErrors`) and two internally inconsistent numbers.
