# Findings and fixes - price-forecast farmer

Ranked by severity. No dispatcher probe was run (not authorized).

## PF-1 - Prompt's named seam is stale: `ForecastVariable` includes price (Low)

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/info-state.ts:128-133`,
  `:169-171`; parser `src/farmbench/tools/registry/info-economy.ts:1161-1174`.
- Why it matters: not a code defect, but an audit brief that still asserts a
  weather-only union would misdirect an agent. Recorded so the premise is not
  trusted.
- Re-verified: union at `info-state.ts:128-133`, predicate at `:169-171`, parser at
  `info-economy.ts:239` / `:1161-1174` (source-verified). Note a second, unrelated
  `ForecastVariable` exists in `engine/weather.ts:143` (`keyof WeatherForecast['confidence']`);
  the brief's seam refers to the `info-state` union, which does include `price`.
- Exact fix: update the design note to reflect the five-member union.
- Positive regression: submitting `variable: 'price'` with a valid subject
  returns OK.
- Negative regression: an unknown variable returns `VALIDATION_ERROR` listing
  the five accepted names.

## PF-2 (Medium -> Low) - Price forecasts silently stay pending when the close is not recorded

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/marketing-plan.ts:480-488`
  (`if (realized === null) continue;`), `:126-151` (`cachedPriceResolver`,
  `allowReplayFallback = false`), `src/farmbench/engine/markets.ts:92`
  (bounded `closeHistory`), callers `src/farmbench/tools/registry/info-economy.ts:1268-1273`,
  `:1329-1334`.
- Why it matters: a submission for a day whose close fell out of the bounded
  history (or was never recorded) is counted as `pending` forever with no
  explanation, so the agent never learns its forecast was unverifiable.
- Re-verified: `continue` still at `marketing-plan.ts:487`, replay fallback still
  opt-in (`:126-151`), and `pending` is still `submissions - verified`
  (`marketing-plan.ts:576`) (source-verified). **Severity corrected Medium -> Low:**
  `MARKET_CLOSE_HISTORY_LIMIT` is **3650** days, not a within-year bound
  (`markets.ts:36`, applied at `:92`), and a close is recorded every evening
  (`market-system.ts:385`), so eviction needs a >10-year run. The remaining defect is the
  missing `unverifiable` bucket for the rare absent-close case.
- Exact fix: return an `unverifiable` bucket with reason `missing_close` from
  `forecastCalibrationReport`, and record enough history (at least 365 days) to
  cover a within-year forecast.
- Note on the fix: the history half is **already implemented**
  (`MARKET_CLOSE_HISTORY_LIMIT = 3650`, `markets.ts:36`); only the `unverifiable` bucket remains.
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
- Re-verified: `submit_forecast` still posts no ledger entry (`info-economy.ts:1242-1289`);
  `spotQuoteForLot` has no forecast input (`markets.ts:763-815`); calibration is descriptive
  (`marketing-plan.ts:465-619`) (source-verified).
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
- Re-verified: append-and-slice still at `info-economy.ts:1262-1265`; limit still
  `FORECAST_SUBMISSION_LIMIT = 500` (`marketing-plan.ts:41`) (source-verified).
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
- Re-verified: top-level aggregates still computed from all errors with only
  `mixedUnits: variables.length > 1` at `marketing-plan.ts:615` (source-verified).
- Exact fix: when `mixedUnits` is true, return `null` for top-level
  `meanAbsoluteError`/`rootMeanSquaredError`/`bias`, forcing per-variable reads.
- Positive regression: a mixed submission set returns `null` at the top level
  and finite `byVariable.price` values.
- Negative regression: a single-variable set is unchanged.

## New findings (enhancement pass)

## NEW-01 - Forecast ids repeat once the 500-entry ring is full (Low)

- Evidence class: source-verified.
- File/symbol: `src/farmbench/tools/registry/info-economy.ts:1245` (id is
  `FC-<year>-<day>-<length+1>`), `:1262-1265` (append then `slice(-500)`).
- Why it matters: at the limit the list length stays 500 after the slice, so the next submission
  reuses id `...-501` while the previous `...-501` is still in the ring. Calibration error records
  are keyed by submission id (`marketing-plan.ts:510`), so two different forecasts become
  indistinguishable and an agent cannot tell which one was scored.
- Exact fix: derive the id from a persisted monotonic counter (or from the evicted maximum + 1),
  not from the current array length.
- Positive regression: 502 submissions produce 500 stored entries with 500 distinct ids
  (today the 502nd reuses the id of the still-stored 501st).
- Negative regression: ids remain stable across a reload and are never reused within a run.

## NEW-02 - `submit_forecast` reports `pending` as the total submission count (Low)

- Evidence class: source-verified.
- File/symbol: `src/farmbench/tools/registry/info-economy.ts:1291-1308`
  (`pending: submissions.length` next to `calibration.pending`).
- Why it matters: the top-level `pending` counts every stored submission, including verified
  ones, while `calibration.pending` is the real unverified count (`marketing-plan.ts:576`). An
  agent reading the top-level field sees a growing "pending" backlog that never clears.
- Exact fix: report `calibration.pending` at the top level (or rename the field to
  `submissions`).
- Positive regression: after a target day passes with a recorded close, top-level `pending`
  decreases by one and `verified` increases by one.
- Negative regression: the total submission count stays available under its own name.

## Enhancement pass summary

| ID | Disposition | Evidence |
| --- | --- | --- |
| PF-1 | Confirmed (Low) | `info-state.ts:128-133`, `:169-171`; `info-economy.ts:239` |
| PF-2 | Corrected (Medium -> Low) | mechanism at `marketing-plan.ts:487`; bound is 3650 (`markets.ts:36`) |
| PF-3 | Confirmed (Medium) | `info-economy.ts:1242-1289`; `markets.ts:763-815`; `marketing-plan.ts:465-619` |
| PF-4 | Confirmed (Low) | `info-economy.ts:1262-1265`; `marketing-plan.ts:41` |
| PF-5 | Confirmed (Low) | `marketing-plan.ts:573-618`, `:615` |
| NEW-01 | New (Low) | `info-economy.ts:1245`, `:1262-1265`; `marketing-plan.ts:510` |
| NEW-02 | New (Low) | `info-economy.ts:1293`; `marketing-plan.ts:576` |

Counts: confirmed 4, corrected 1, invalidated 0, superseded 0, needs-runtime 0, new 2.
Severity after the pass: Critical 0, High 0, Medium 1, Low 6. All evidence is
source-verified; runtime not re-probed.
