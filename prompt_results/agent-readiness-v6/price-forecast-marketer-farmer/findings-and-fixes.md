# Findings and fixes - price-forecast marketer

## PFM-01 - Critical - The 401st forecast submission crashes the next tick

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/tools/registry/info-economy.ts:1275-1302` retains `FORECAST_SUBMISSION_LIMIT = 500` (`src/farmbench/engine/marketing-plan.ts:41`); `src/farmbench/engine/state/invariants-sensing-marketing-water.ts#assertForecasts` (`:310-355`) rejects more than `MAX_ROUND5_ENTRIES = 400` (`:64`); the invariant runs every tick via `assertStateInvariants` (`invariants.ts:204`, `tick.ts:110-118`).
- **Why:** after 401 submissions the persisted `state.forecasts` array has 401 entries, so the next `runTick` throws `TypeError: forecasts must be a bounded array` - a harness crash caused by normal use of a phase-free tool. A second, latent crash hides behind it: the id is `FC-<year>-<day>-<length+1>` derived from the retained length, so once the array is at its cap, two same-day submissions get the same id and `assertForecasts` rejects the duplicate.
- **Fix:** use one constant for the tool slice and the invariant bound (slice to `MAX_ROUND5_ENTRIES`, or raise the forecast bound to `FORECAST_SUBMISSION_LIMIT`), and allocate forecast ids from a persisted monotonic sequence (`programsState.funds`) instead of the retained array length.
- **Positive regression:** submit 450 forecasts → no invariant failure, the array stays within the published bound, and ids are unique.
- **Negative regression:** a single submission still records one bounded row and verifies against the recorded close.

## PFM-02 - Medium - Forecast accuracy is descriptive only

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/marketing-plan.ts#forecastCalibrationReport` (`:465-640`) consumed only by `info-economy.ts` readouts, `info-value.ts` and `observe.ts` rows; `src/farmbench/validity/persona-lanes.ts:108` is a proxy lane.
- **Why:** the persona's whole edge is forecast accuracy, yet no cash, standing, market or advice path reads it. Accurate and inaccurate forecasts settle identically. This is the code-side counterpart of the still-open PFM-08 evidence gap.
- **Fix (design):** give calibration a bounded, documented consequence - for example analyst/buyer standing, or a signal-quality band on future paid advice - or declare forecasts a scoring exercise and stop describing them as an economic edge.
- **Positive regression:** a season of accurate price forecasts measurably improves the named consequence versus a season of deliberately inverted forecasts.
- **Negative regression:** a forecast error band is unchanged when the market path is unchanged.

## PFM-03 - Low - One `buy_sensor` call can install duplicate devices

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/tools/registry/info-economy.ts:336-352` checks `duplicateActiveSensor` once, then installs `quantity` devices (`:383-392`); `sensorNoiseMultiplier` dedupes by `sensorId:fieldId` (`src/farmbench/engine/info-sensors.ts:193-200`).
- **Why:** `quantity: 2` pays twice and adds owner hours for a second device that cannot reduce noise.
- **Fix:** include the pending batch in the duplicate check (or cap one device per sensor/field per call).
- **Positive regression:** `quantity: 2` with an already active device → `DUPLICATE_SENSOR`.
- **Negative regression:** `quantity: 2` on two distinct fields installs two useful devices.

## PFM-04 - Low - Same-day forecasts are pooled into calibration

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/marketing-plan.ts#createForecastSubmission` (`:354-358`), scoring at `:476-479`.
- **Why:** only strictly past targets are rejected, so a forecast for the current day (whose price is already visible) is scored with real multi-day forecasts and lowers the apparent skill needed for good MAE.
- **Fix:** require `targetAbsolute > currentAbsolute` for scored submissions.
- **Positive regression:** a same-day price target → `VALIDATION_ERROR`.
- **Negative regression:** a next-day target is accepted and scored against the recorded close.

## PFM-05 - Low - Implementation-map documents named by the prompt are absent

- **Evidence class:** source-verified (directory listing of `lat.md/`).
- **Where:** `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md` do not exist.
- **Fix:** restore the maps or point the prompts at the current documents.
- **Positive regression:** every `lat.md/...` path in the prompt resolves.
- **Negative regression:** removing a referenced map fails the prompt-lint check.

## Notes

- PFM-07 is treated as resolved per the brief and re-checked (crop-scoped price subject, market-backed validation).
- PFM-08 remains an evidence gap that this batch cannot close.
- All runtime behaviour is not re-probed.
