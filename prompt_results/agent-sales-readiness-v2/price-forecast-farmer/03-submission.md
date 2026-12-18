# Stage 3 — Submission

**Question:** does `createForecastSubmission` accept a price forecast with an interval and
persist it with live callers?

**Docs read:** `lat.md/marketing-channels.md#Marketing plans`,
`lat.md/information-programs.md` (forecast dating and intervals).

## What works

- `src/farmbench/engine/marketing-plan.ts#createForecastSubmission` (lines 332–422)
  validates: non-empty id, target year/day in range, target not strictly in the past,
  finite value, `p10`/`p90` supplied together, finite and ordered, point inside the
  interval, positive price interval floor, crop subject required for `price`, positive
  price, rain-probability 0–100, temperature −80..70 °C and precipitation 0–500 mm.
- The live caller is the `submit_forecast` tool
  (`src/farmbench/tools/registry/info-economy.ts`, order 84, lines 1191–1358). It
  persists the submission twice: `extendedSystems.infoNetwork.forecastSubmissions`
  (lines 1309–1312) and the public `state.forecasts` seam via
  `toForecastRecordState` (lines 1327–1335), both sliced to
  `FORECAST_SUBMISSION_LIMIT` (`src/farmbench/engine/marketing-plan.ts`, line 41 = 400).
- The submission immediately returns the calibration view built from the retained
  submissions (`forecastCalibrationReport` + `forecastIntervalCoverageAllVariables`,
  lines 1315–1355).
- The invariant hub validates the persisted seam on every commit:
  `src/farmbench/runner/dispatcher.ts#invokeToolCore` calls
  `assertStateInvariants` after each handler (line 1620), which reaches
  `src/farmbench/engine/state/invariants-sensing-marketing-water.ts#assertSensingMarketingWaterState`
  (line 71) and `#assertForecasts` (lines 311–356). The invariant requires unique ids,
  at most 400 rows and `horizonDays` in 1..3650.

## What is broken or missing for an AI agent

1. **Duplicate forecast ids at the retention cap.** The tool derives the id from the
   array length: `FC-<year>-<day>-<length + 1>` (info-economy line 1292), then truncates
   to a *fixed-length* 400-entry array (lines 1309–1312, 1327–1335). Once 400 entries are
   retained, every further submission on the same day gets the same id again, and
   `#assertForecasts` rejects the call with `INVARIANT_VIOLATION`.
   **Probe (seed-independent, real `createForecastSubmission`/`toForecastRecordState`,
   replicating the tool's id and slice lines):** after 400 retained submissions the ids
   are 400 unique; after two more submissions on day 201 the array holds 400 records but
   only 399 unique ids, the last two both `FC-0-201-401`. Result: the retention scheme
   cannot slide; the 401st forecast is unsubmittable for the rest of the run.
2. **Horizon overflow passes the tool and fails the invariant.** `createForecastSubmission`
   places no upper bound on `targetYearIndex`, while `#assertForecasts` caps
   `horizonDays` at 3650 (the same 10-year bound as
   `marketing-plan.ts#PRICE_HISTORY_MAX_DAYS`). **Probe (seed 1):** a target of year 11,
   day 1 from year 0, day 1 yields `horizonDays = 4015`, which the tool accepts and the
   invariant rejects.
3. **Same-day hindsight is accepted at submission time.** `createForecastSubmission`
   rejects only `targetAbsolute < currentAbsolute` (lines 355–359), so a forecast for
   the current day is allowed; calibration verifies it later (see stage 4).
4. **Documented cap is wrong.** `lat.md/marketing-channels.md#Marketing plans` says the
   read tool keeps the newest `FORECAST_SUBMISSION_LIMIT` **(500)** submissions; the
   shipped constant is **400** (`marketing-plan.ts`, line 41). The `lat.md/.cache`
   parse of an older source shows 500, i.e. the doc tracked an earlier code state.

## How to fix

- Replace the length-based id with a persisted high-water sequence (the pattern used by
  `src/farmbench/core/ids.ts#nextSequenceAfter` / `uniquePrefixedId`) or compute
  `max(existing suffix) + 1`.
- In `createForecastSubmission`, reject `targetYearIndex * 365 + targetDay` beyond
  `PRICE_HISTORY_MAX_DAYS` (3650) with a clear `RangeError`, mirrored as a
  `VALIDATION_ERROR` in the tool.
- Reject `targetAbsolute <= currentAbsolute` (see stage 4 for why equality is the
  hindsight exploit).
- Update `lat.md/marketing-channels.md` to 400, or restore the constant to 500 and
  re-check the invariant cap.
