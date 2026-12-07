# Findings and fixes — price-forecast marketer farmer

Ranked Critical / High / Medium / Low. No Critical or High findings were established by
source tracing. Every finding is **source-verified** unless stated.

---

## PFM-01 — Horizon-based forecast target day does not roll the year boundary

- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/tools/registry/info-economy.ts#submitForecast`
  (target-day resolution, ~lines 1197-1214); validated by
  `src/farmbench/engine/marketing-plan.ts#createForecastSubmission` (~lines 345-357).
- **Why:** when `horizonDays > 0` the tool computes
  `targetDay = state.clock.day + horizonDays` and leaves `targetYearIndex` at the current
  year. Near the end of a year this exceeds 365 and `createForecastSubmission` rejects it
  as an invalid target date, even though the intended date is in the next year. The agent
  gets a validation error for a legitimate future forecast.
- **Exact fix:** in `submitForecast`, when the resolved target day exceeds 365, carry
  `Math.floor((day - 1) / 365)` into `targetYearIndex` and reduce the day to
  `((day - 1) % 365) + 1` before calling `createForecastSubmission`. Keep explicit
  `targetYearIndex`/`targetDay` arguments authoritative when supplied.
- **Positive regression:** on day 360 submit a price forecast with `horizonDays: 10`;
  expect `OK` with target year +1 and target day 5, and it becomes verifiable after that
  close is recorded.
- **Negative regression:** an explicit past target (`targetYearIndex`/`targetDay` before
  the clock) still returns `VALIDATION_ERROR` and no submission is stored.

---

## PFM-02 — Advice and forecast weather reads bypass the regime-aware resolver

- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/tools/registry/info-advice.ts#weatherAdviceGround`
  (heat branch, `dailyWeather(seed, day)`); `src/farmbench/engine/marketing-plan.ts#forecastCalibrationReport`
  (weather branch, `dailyWeather(seed, submission.targetDay)`).
- **Why:** `dailyWeather(seed, day, regime = 'normal')` is regime-parameterised
  (`src/farmbench/engine/weather.ts:369-373`), and `weatherForStateRead` is documented as
  the single regime-aware resolver for every read path (`lat.md/weather.md#Daily weather`).
  These two call sites pass no regime, so in a drought/wet/heat/cool year paid heat
  advice and weather-forecast calibration are scored against neutral weather while
  field weather and `get_weather_forecast` use the persisted regime. The agent sees
  contradictory weather truth.
- **Exact fix:** thread the persisted climate regime into both call sites (use
  `weatherForStateRead` or pass `state.climate`/the resolved regime to `dailyWeather`),
  keeping the same seed and day.
- **Positive regression:** in a `drought` regime, a heat advice read and a `tMaxC`
  forecast score match the `get_weather_forecast` values for the same day.
- **Negative regression:** in `neutral` the values are byte-identical to today's output,
  so existing hashes do not change.

---

## PFM-03 — Value-of-information legacy coverage scores price forecasts as precipitation

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/tools/registry/info-value.ts#get_value_of_information`
  (`legacyIntervalCoverage`, ~lines 150-154); consumer
  `src/farmbench/engine/weather.ts#forecastIntervalCoverage` (~lines 1783-1829).
- **Why:** `get_value_of_information` passes **all** `info.forecastSubmissions` to the
  weather-only `forecastIntervalCoverage`, while `submit_forecast` and
  `get_forecast_calibration` correctly filter to non-price submissions
  (`info-economy.ts:1274-1276,1335-1337`). A price submission with `p10`/`p90` is scored
  against `weather.precipMm` (the fallback branch at `weather.ts:1816-1827`), so the
  "legacy" figure is polluted by unrelated forecasts and can mislead the agent's read of
  information value.
- **Exact fix:** filter to `!isPriceForecastVariable(entry.variable)` before calling
  `forecastIntervalCoverage`, as the other two call sites do.
- **Positive regression:** submit one weather interval and one price interval; the
  legacy coverage counts only the weather interval (`verifiedIntervals === 1`).
- **Negative regression:** with only weather submissions the number is unchanged from
  today.

---

## PFM-04 — Marketing-plan grade measures intent, not realized price or outcome

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/marketing-plan.ts#evaluateMarketingPlan`
  (~lines 256-328).
- **Why:** the coherence score is 65% acreage match, 20% sale-share sanity and 15%
  strategy coherence; it never reads market prices, actual sales or the target price. An
  agent can be graded "coherent" with a plan that loses money, so the grade is not an
  outcome signal. The documentation calls plans intent records, but the returned `grade`
  invites over-trust.
- **Exact fix:** either (a) rename/annotate the field as `intentGrade` in the evaluation
  payload, or (b) add a separate `realizedOutcome` block computed from actual sale records
  and target prices, leaving `coherenceScore` unchanged.
- **Positive regression:** a plan whose crops are all planted and whose strategy matches
  its contract share still grades `coherent`; the new outcome block reports realized
  sales separately.
- **Negative regression:** a plan with a nonsense strategy still grades
  `contradictory`.

---

## PFM-05 — Price-forecast replay fallback ignores market-rhythm report steps

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/marketing-plan.ts#marketClosesForDay`
  (~lines 58-81); reached via `cachedPriceResolver(_, allowReplayFallback = true)`.
- **Why:** the replay path calls `stepMarketPrices` day by day but does not apply
  `advanceMarketRhythmNight`'s report-day steps. When market rhythm is enabled, the live
  close history and the replay fallback disagree on the same day, so a forecast scored
  through the fallback is compared with a different price path than the one the farm
  actually experienced. The tool call sites currently pass `allowReplayFallback = false`,
  so the impact is limited to exported API users.
- **Exact fix:** in the replay loop, after each evening step apply the same
  `MARKET_REPORTS` / `reportStepBps` adjustment for due reports (or simply require
  `closeHistory` whenever `marketRhythm` is enabled and reject the fallback).
- **Positive regression:** with market rhythm enabled, replay and recorded close agree on
  a report day.
- **Negative regression:** with market rhythm absent, replay output is unchanged.
