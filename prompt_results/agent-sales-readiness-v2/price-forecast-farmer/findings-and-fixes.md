# Findings and fixes - price-forecast farmer

Ranked by severity. Evidence is source-verified against the current tree; no
dispatcher probe was run (`--seed 1` runtime not re-probed), so no runtime
outcome is claimed.

## PF-1 - Forecast accuracy has no settlement effect (High)

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/markets.ts#sellSpotLot` (`:940-1000`),
  `src/farmbench/engine/marketing-plan.ts#evaluateMarketingPlan` (`:256-329`),
  `src/farmbench/tools/registry/info-economy.ts#submit_forecast`
  (`:1152-1327`), `#get_forecast_calibration` (`:1331-1374`).
- Live-caller chain: `submit_forecast` persists the submission; the only
  consumers are the calibration/value reads; no sale, fee or standing path
  imports `isPriceForecastVariable`, `forecastCalibrationReport` or
  `marketingPlan.targetPriceCentsPerUnit`.
- Why it matters: the documented forecast-driven-selling loop has no engine
  edge; a perfect and a useless forecast settle identically for the same sale.
  The whole lens is advisory-only.
- Exact fix: let a marketing-plan target or forecast populate a resting order
  the sale path executes (or apply an accuracy-linked fee/eligibility), so a
  forecast can change the executed price.
- Positive regression: two runs differing only in forecast accuracy realize
  different cash.
- Negative regression: without a forecast-bound order the sale price is
  unchanged from today.

## PF-2 - Persisted forecast records never resolve (Medium)

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/state/sensing-state.ts#ForecastRecordState`
  (`:88-103`); writer `src/farmbench/tools/registry/info-economy.ts:1293-1301`;
  readers `src/farmbench/engine/observe-alerts.ts#resolvedForecastOutcomes`
  (`:3182-3210`), `src/farmbench/engine/observe-views.ts:1553-1567`.
- Why it matters: no code writes `resolvedYearIndex`/`resolvedDay`/
  `realizedValue`/`error`, so resolved outcomes are always empty, the
  marketing slice always reports `resolved: false`, and the interval-hit
  readout can never be produced from state. Calibration recomputes on demand
  but never persists.
- Exact fix: resolve matching `state.forecasts` rows when a close is recorded
  (or when the calibration tool runs), writing all four fields together as
  the invariant requires.
- Positive regression: after the target close, `resolvedForecastOutcomes`
  returns one row with `intervalHit` computed.
- Negative regression: unresolved rows stay untouched.

## PF-3 - Duplicate forecast ids once the 500-entry ring is full (Medium)

- Evidence class: source-verified.
- File/symbol: `src/farmbench/tools/registry/info-economy.ts:1248` (id from
  `length + 1`), `:1273-1275` and `:1299` (`slice(-500)`), invariant
  `src/farmbench/engine/state/invariants-sensing-marketing-water.ts:326-347`.
- Why it matters: at the cap the length stays 500, so each new submission on
  the same day reuses `FC-y-d-501`; the duplicate id fails `assertForecasts`
  at the next invariant check, turning a normal submission into a state error.
- Exact fix: derive the id from a monotonic counter (or a collision-checked
  suffix) instead of array length.
- Positive regression: submitting 501 forecasts yields 501 distinct ids.
- Negative regression: ids stay stable for existing records.

## PF-4 - Forecast horizon alert compares day-of-year only (Low)

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/observe-alerts.ts:3068-3082`.
- Why it matters: `clock.day >= forecast.day + forecast.horizonDays` ignores
  `yearIndex`; across a year boundary the alert fires on the wrong day (or
  never) even though the forecast is still within its horizon.
- Exact fix: compare absolute days (`yearIndex * 365 + day`) like the
  calibration report does.
- Positive regression: a forecast from day 360 with a 10-day horizon alerts on
  year-1 day 5.
- Negative regression: same-year behaviour unchanged.

## PF-5 - submit_forecast reports `pending` as the total count (Low)

- Evidence class: source-verified.
- File/symbol: `src/farmbench/tools/registry/info-economy.ts:1305-1313`.
- Why it matters: `pending: submissions.length` contradicts the calibration
  report's own `pending` (unverified residual) in the same payload, so an
  agent reading the top-level field overestimates open forecasts.
- Exact fix: report `verified.pending` or rename the field to `submissions`.
- Positive regression: after one verified submission the field is 0.

## PF-6 - Unverifiable price forecasts silently stay pending (Low)

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/marketing-plan.ts:480-488`.
- Why it matters: a target day with no recorded close returns `null` and the
  submission is skipped without a reason; it remains in `pending` forever and
  the agent cannot tell "not due yet" from "never verifiable".
- Exact fix: count and expose skipped reasons (`not_due`, `no_close`).
- Positive regression: a missing close produces a `no_close` count.

## Counts

Critical 0, High 1, Medium 2, Low 3.
