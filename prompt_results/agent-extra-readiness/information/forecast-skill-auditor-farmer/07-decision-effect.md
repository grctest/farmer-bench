# Stage 7 - Decision effect

Verdict: **partial**. Forecast scores are readable and can inform the agent's
planning, but the persisted forecast records are never resolved, so the outcome
views are dead.

## What the stage promises

A forecast should change a work order or marketing decision with observable
value.

## What the code does

- Calibration is exposed to the agent after every submission and in
  `get_forecast_calibration` / `get_value_of_information`
  (`src/farmbench/tools/registry/info-economy.ts:1282-1314, 1343-1370`;
  `info-value.ts:152-170`). A `v6-price-forecast-timing-farmer` persona lane names
  `forecast.forecastCalibrationReport` as its state-derived close
  (`src/farmbench/validity/persona-lanes.ts:106-110`).
- `submit_forecast` also appends a `ForecastRecordState` to `state.forecasts`
  (`toForecastRecordState`, `src/farmbench/tools/registry/info-records.ts:142-174`)
  with optional `resolvedYearIndex`, `resolvedDay`, `realizedValue`, `error`
  (`src/farmbench/engine/state/sensing-state.ts:93-101`).
- `resolvedForecastOutcomes` reads those resolved fields
  (`src/farmbench/engine/observe-alerts.ts:3181-3212`) for observation views and
  advice `outcomeToDate` (`src/farmbench/engine/observe.ts:3485-3507`).

## What works

- The calibration report is a real decision input: it tells the agent whether its
  price/weather calls are skilled, and interval coverage shows whether its bands
  are honest.

## What is missing

- No code in `src/` ever writes `resolvedYearIndex`/`resolvedDay`/`realizedValue`
  on `state.forecasts` (grep: only readers, invariants and the type declaration).
  `resolvedForecastOutcomes` therefore always returns `[]`, and the observation's
  `outcomeToDate` for advice reads and the forecast outcome views never appear.
  The on-the-fly calibration report works, but the persisted outcome seam is
  dead. FC-02.

Runtime: **not re-probed**.
