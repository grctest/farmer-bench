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
- **Re-verified:** `info-economy.ts:1190-1214` (year defaults to the clock year while
  `horizonDays` is added to `clock.day`), `marketing-plan.ts:345-358` (day > 365 and past-target
  rejection) (source-verified).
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

## PFM-02 (Medium, scope corrected) — Advice and forecast weather reads bypass the regime-aware resolver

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
- **Re-verified:** `info-advice.ts:122-127` (heat), `marketing-plan.ts:490` (weather calibration),
  `weather.ts:369-373` (regime parameter) (source-verified).
- **Exact fix:** thread the persisted climate regime into both call sites (use
  `weatherForStateRead` or pass `state.climate`/the resolved regime to `dailyWeather`),
  keeping the same seed and day.
- **Improved fix:** the scope is incomplete - the frost branch also bypasses the resolver:
  `info-advice.ts:128-135` calls `forecastWeatherWithConfidence`, whose `forecastWeather` falls
  through to `dailyWeather(seed, targetDay)` when no field options are supplied
  (`weather.ts:585-598`). Fix all three reads. For the two target-day reads use
  `weatherForStateRead({ seed, climate: state.climate, yearIndex: <submission.targetYearIndex or
  state.clock.yearIndex>, day })`; for the frost forecast, pass the climate/field options through
  `forecastWeatherWithConfidence` so its point truth uses `weatherForField`/the regime rather than
  the regime-blind default. Note `dailyWeather` ignores the year, so the current code cannot even
  see a per-year regime; `weatherForStateRead` resolves it with `climateRegimeForYear`.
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
- **Re-verified:** `info-value.ts:150-154` passes every submission; `weather.ts:1783-1829` scores
  non-builtin variables against `precipMm > 0 ? 100 : 0` when no resolver is supplied
  (source-verified).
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
- **Re-verified:** `marketing-plan.ts:256-328` - the score is `acreageMatch*0.65 + saleShare*0.2 +
  strategy*0.15` (`:300-304`) and reads no price, sale or target-price state (source-verified).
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
- **Re-verified:** `marketing-plan.ts:58-81` replays only `stepMarketPrices`; the report step lives
  in `advanceMarketRhythmNight` (`market-rhythm.ts:83-138`); `cachedPriceResolver` defaults
  `allowReplayFallback` to false (`marketing-plan.ts:126-129`) and every tool call site passes only
  `closeHistory` (source-verified).
- **Exact fix:** in the replay loop, after each evening step apply the same
  `MARKET_REPORTS` / `reportStepBps` adjustment for due reports (or simply require
  `closeHistory` whenever `marketRhythm` is enabled and reject the fallback).
- **Positive regression:** with market rhythm enabled, replay and recorded close agree on
  a report day.
- **Negative regression:** with market rhythm absent, replay output is unchanged.

---

## New findings (enhancement pass)

## NEW-01

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/market-rhythm.ts#marketRhythmAlerts` (`:184-207`),
  consumed at `src/farmbench/engine/observe-views.ts` (`:3422`).
- **Why:** every market-report alert is emitted with only `id`, `kind`, `message` and `severity`.
  It names no `enablingTool` and no `deadlineDay`, unlike peer alert producers (e.g.
  `herdWorkAlerts` at `herd-work.ts:629-630` sets `enablingTool: 'manage_herd_work'` and a
  deadline). The agent is told a report is due but not which tool to open, and the alert cannot be
  sorted by deadline in the observation view - the RC1 "observation without enablement" pattern.
  The `calendar` action is the natural enabling tool but is not advertised on the alert.
- **Exact fix:** add `enablingTool: 'manage_markets'` (and `deadlineDay: reportOrdinal` plus the
  report id in structured data) to each alert in `marketRhythmAlerts`, matching the peer alert
  shape.
- **Positive regression:** seven days before a report day the observation contains the report
  alert with `enablingTool: 'manage_markets'` and the correct `deadlineDay`.
- **Negative regression:** when the report has already been applied (or market rhythm is not
  enabled) no alert is emitted, and the alert list stays empty.

---

## Enhancement pass summary

| Finding | Disposition | Notes |
|---------|-------------|-------|
| PFM-01 | Confirmed | Re-verified at `info-economy.ts:1190-1214`, `marketing-plan.ts:345-358`; fix valid as written. |
| PFM-02 | Corrected | Scope was incomplete: the frost branch is also regime-blind via `forecastWeather` (`weather.ts:585-598`). Severity unchanged (Medium); improved fix recorded. |
| PFM-03 | Confirmed | Re-verified at `info-value.ts:150-154`, `weather.ts:1783-1829`; fix valid as written. |
| PFM-04 | Confirmed | Re-verified at `marketing-plan.ts:256-328`; fix valid as written. |
| PFM-05 | Confirmed | Re-verified at `marketing-plan.ts:58-81`, `126-129`; fix valid as written. |
| NEW-01 | New | Market-report alerts carry no `enablingTool`/deadline (Low). |

Counts: 4 confirmed, 1 corrected, 0 invalidated, 1 new. Enhanced totals: Medium 2, Low 4, High 0,
Critical 0. No runtime was re-probed; every claim above is source-verified.

<!-- implementation-progress:start -->
## Implementation progress (updated)

Related fixes have been implemented in source since this report was written:

- `FIX-INFOVALUE` - get_value_of_information returns a code instead of throwing after a parcel sale. Source: `tools/registry/info-value.ts`. Test: `tests/unit/tools/enh-info-value.test.ts`.

Re-verify scope before re-reporting. If the specific finding is closed, mark it closed;
if a residual gap remains, narrow the finding to that gap. Full register:
`prompt_results/_synthesis/06-implementation-register.md`.
<!-- implementation-progress:end -->
