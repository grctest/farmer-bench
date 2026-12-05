# 04 — Calibration (prompt §3.4)

Question: does `forecastCalibrationReport` score price accuracy, or only
weather-only outcomes? **Evidence: source-verified. Price is scored; the
aggregate metric is unit-mixed.**

- Scorer: `engine/marketing-plan.ts:402#forecastCalibrationReport` — for
  past-due submissions, price variable resolves via
  `cachedPriceResolver` → `realizedMarketPriceCents:92` (replayed closes,
  see 05); weather via `dailyWeather`. Errors carry per-entry
  `forecast`/`actual`/`absoluteError`/`squaredError` (`:446-456`); Brier only
  for `rainProbability` (`:442-445`).
- Aggregate flaw: top-level `meanAbsoluteError`/`rootMeanSquaredError`/
  `bias` pool **all** errors regardless of variable (`:463-490`) — cents/bu
  averaged with °C, mm and %. With even one weather + one price forecast the
  headline numbers are meaningless; only `errors[]` (filterable by caller)
  is sound. No per-variable aggregate exists.
- Interval coverage: `forecastIntervalCoverageAllVariables:505` scores price
  intervals against replayed closes and merges with weather — but surface
  parity is broken:
  - `get_forecast_calibration` (`info-economy.ts:1254-1259`) reports
    **weather-only** `intervalCoverage`, labelled
    `intervalCoverageScope:'weather'`;
  - `submit_forecast` response (`:1214-1220`) also weather-only;
  - `get_value_of_information` (`info-value.ts:141-151`) reports
    all-variables coverage + `legacyIntervalCoverage` + realized price
    `actual` for the latest due price forecast.
  An agent using the calibration tool is told price intervals are
  unscored; the VOI tool is where they actually are.
- Live callers: `submit_forecast` response, `get_forecast_calibration`,
  `get_value_of_information` (all above); lat claim
  (`information-programs.md:17`) matches VOI behavior.

**Works.** Price forecasts really are scored (MAE per entry, interval
coverage in VOI).
**Gaps.** Pooled-unit aggregates (F-07-3 Medium); weather-only coverage on
the calibration-named tool (F-07-4 Medium).
