# Stage 8 — Evidence and settlement

**Question:** does a fixed-seed 365-day year show forecast skill actually scored, or is the mechanic cosmetic?

## What works

- In source the mechanic is live: intervals generated (`weather.ts#forecastWeatherWithConfidence`), consumed in observations, submissions persisted (`info-economy.ts#submit_forecast`), and point skill scored across all five variables (`marketing-plan.ts#forecastCalibrationReport`). **[source-verified]**

## What is broken / missing

- Interval coverage for price is cosmetic (F1) and interval identity is absent (F2), so the *interval* promise is only partially observable. No runtime evidence was regenerated this re-run (bun unavailable); the committed `docs/reference/scripted-year-baseline.json` is a scripted-driver artifact, not a forecast-skill probe. **[committed-artifact]**

## How to fix

- Add a fixed-seed probe that submits weather and price forecasts with intervals, advances past targets, and asserts both point scores and interval coverage for each variable in `get_forecast_calibration`; commit the JSON as future evidence.
