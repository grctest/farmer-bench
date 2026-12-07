# Findings and fixes - price-forecast farmer

Ranked by severity. No dispatcher probe was run (not authorized).

## PF-1 - Prompt's named seam is stale: `ForecastVariable` includes price (Low)

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/info-state.ts:128-133`,
  `:169-171`; parser `src/farmbench/tools/registry/info-economy.ts:1161-1174`.
- Why it matters: not a code defect, but an audit brief that still asserts a
  weather-only union would misdirect an agent. Recorded so the premise is not
  trusted.
- Exact fix: update the design note to reflect the five-member union.
- Positive regression: submitting `variable: 'price'` with a valid subject
  returns OK.
- Negative regression: an unknown variable returns `VALIDATION_ERROR` listing
  the five accepted names.

## PF-2 - Price forecasts silently stay pending when the close is not recorded (Medium)

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/marketing-plan.ts:480-488`
  (`if (realized === null) continue;`), `:126-151` (`cachedPriceResolver`,
  `allowReplayFallback = false`), `src/farmbench/engine/markets.ts:92`
  (bounded `closeHistory`), callers `src/farmbench/tools/registry/info-economy.ts:1268-1273`,
  `:1329-1334`.
- Why it matters: a submission for a day whose close fell out of the bounded
  history (or was never recorded) is counted as `pending` forever with no
  explanation, so the agent never learns its forecast was unverifiable.
- Exact fix: return an `unverifiable` bucket with reason `missing_close` from
  `forecastCalibrationReport`, and record enough history (at least 365 days) to
  cover a within-year forecast.
- Positive regression: a forecast for a day with a recorded close appears in
  `errors` with a finite MAE.
- Negative regression: a forecast for a day with no close appears in
  `unverifiable`, not `pending`, and the total still equals submissions.

## PF-3 - Forecast accuracy has no economic consequence (Medium)

- Evidence class: source-verified.
- File/symbol: `src/farmbench/tools/registry/info-economy.ts:1242-1289`
  (persists only; no ledger/reputation), `src/farmbench/engine/marketing-plan.ts:465-619`
  (descriptive scoring), `src/farmbench/engine/markets.ts:763-814` (sale price
  independent of forecasts).
- Why it matters: the persona's "forecast-led farm" edge is purely the agent's
  own timing skill. There is no reward for calibration and no penalty for a bad
  forecast, so the documented loop is advisory.
- Exact fix: add a bounded, state-derived sale adjustment or a scoring term
  gated on a verified price forecast for the sold crop and day.
- Positive regression: a verified accurate price forecast yields a strictly
  better settlement than an inaccurate one at the same seed and sale day.
- Negative regression: with no forecast the sale settles exactly as today.

## PF-4 - No dedupe or cost on repeated identical forecasts (Low)

- Evidence class: source-verified.
- File/symbol: `src/farmbench/tools/registry/info-economy.ts:1262-1265`,
  `src/farmbench/engine/marketing-plan.ts:41`.
- Why it matters: the agent can append the same forecast repeatedly for free,
  skewing coverage/aggregate metrics and crowding the 500-entry ring.
- Exact fix: replace an existing identical `(variable, subjectId, targetDay)`
  entry instead of appending.
- Positive regression: two identical submissions produce one stored entry.
- Negative regression: distinct target days are all retained.

## PF-5 - Top-level calibration aggregates mix units (Low)

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/marketing-plan.ts:573-618`
  (`mixedUnits` flag at `:615`, aggregates still computed).
- Why it matters: a MAE averaged over cents and degrees is meaningless; an agent
  reading the top-level number can be misled.
- Exact fix: when `mixedUnits` is true, return `null` for top-level
  `meanAbsoluteError`/`rootMeanSquaredError`/`bias`, forcing per-variable reads.
- Positive regression: a mixed submission set returns `null` at the top level
  and finite `byVariable.price` values.
- Negative regression: a single-variable set is unchanged.

## Counts

Critical 0, High 0, Medium 2, Low 3.
