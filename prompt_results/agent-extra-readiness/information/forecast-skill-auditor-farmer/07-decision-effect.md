# Stage 7 — Decision effect

Question: does a forecast change a work order or marketing decision with observable value?

## What works

- Weather forecasts (from `forecastWeatherWithConfidence`) feed work-window and spray/harvest advisory reads; the agent can act on them, and the calibration report lets it learn its own error.
- Price forecasts are scored in the same quote unit as the market, so the agent can compare its forecast with the realized close.

## What is broken or missing

- Forecast submissions carry no engine consequence: no work order, obligation, price or NAV reads `forecastSubmissions` or `ForecastRecordState`; the calibration report is a read-only self-assessment. The docs say intent is "recorded and forecast accuracy measured", which holds, but there is no reward for skill (F5).
- The marketing plan's `evaluateMarketingPlan` does not consume submitted forecasts, so a forecast cannot move the plan grade.

## Evidence

- Source-verified: `marketing-plan.ts#evaluateMarketingPlan` and `#forecastCalibrationReport`; grep shows `forecastSubmissions` read only by info tools and observation.
