# Stage 6 — Calibration report

## Question

Does `forecastCalibrationReport` score all promised variables, not just weather?

## Intended contract (docs)

`lat.md/marketing-channels.md#Marketing plans` (lines 27–29) promises that forecast submissions are captured "for later error analysis" and explicitly names price forecasts. `lat.md/weather.md#Forecasts` (lines 13–17) provides the weather side. `lat.md/validity.md#Calibration and performance` (lines 19–25) describes calibration bands for modeled economics — a separate subsystem, not forecast skill.

## What works

- `src/farmbench/engine/marketing-plan.ts#forecastCalibrationReport:282-369` is a real scorer with live callers and deterministic metrics: `submissions`, `verified`, `pending`, `meanAbsoluteError`, `rootMeanSquaredError`, `bias`, `brierScore`, and per-row `ForecastErrorRecord`.
- It has three production callers: `src/farmbench/tools/registry/info-economy.ts:1100` (submit), `:1125` (get report), and `src/farmbench/tools/registry/info-value.ts:107` (VOI summary). The chain is dispatcher → tool → helper → `dailyWeather`.
- Weather variables are truly settled: the `--seed 1` probe submitted two `tMaxC` forecasts and got `submissions:2, verified:2, pending:0, errorCount:2`, with `variables:['tMaxC','tMaxC']`. The `rainProbability` branch computes a Brier score at `marketing-plan.ts:308-311` against a 0/100 precipitation indicator.

## What is broken or missing for an AI agent

- **Only weather is scored.** `marketing-plan.ts:294` resolves actuals solely from `dailyWeather(seed, submission.targetDay)`; line 295–304 maps `tMaxC, tMinC, precipMm, rainProbability` and nothing else. Since `ForecastVariable` cannot carry price (Stage 4), **no price forecast can ever appear in a calibration report**, directly contradicting the focus promise. Finding [F1](findings-and-fixes.md#f1-critical).
- **The report depends on which caller invoked it.** The same submission was scored with actual 10.2 through `submit_forecast` and 9.6 through `get_forecast_calibration`/`get_value_of_information` (Stage 5 / F2). Skill metrics are therefore not a single source of truth.
- **Interval skill is absent.** The report never sees p10/p90 (Stage 3), so "confidence" has no measured reliability. An agent cannot learn whether its interval widths are useful, only whether its point values were close.
- **The report is not wired to validity or settlement.** No `ValidityEvidence` section, gate, score card, or NAV input consumes `ForecastCalibrationReport`; `grep` shows its only readers are the three tools above. This is consistent with the tool description ("never change farm physics") but means "measure forecast accuracy" is a display-only metric. Finding [F6](findings-and-fixes.md#f6-medium).

## Fix

1. Add a price actual resolver to `forecastCalibrationReport` keyed by `ForecastSubmission.cropId` and target day (reuse the market price path from `src/farmbench/engine/markets.ts#stepMarketPrices`) and extend `ForecastErrorRecord` with variable/unit identity.
2. Pass the run seed from context at all three call sites; delete the hardcoded `'farmbench'` literal.
3. Add band-coverage metrics (p10/p90 hit rates and mean width) and, if skill is meant to matter, feed the report into a `get_forecast_skill` read that is included in the run's evidence bundle; otherwise label the metric advisory in `lat.md/marketing-channels.md#Marketing plans`.

## Evidence citations

`src/farmbench/engine/marketing-plan.ts#forecastCalibrationReport:282`, lines 294–311, `#ForecastErrorRecord:256`, `#ForecastCalibrationReport:270`; `src/farmbench/tools/registry/info-economy.ts:1100`, `:1125`; `src/farmbench/tools/registry/info-value.ts:107`; `--seed 1` probe fields `GET_CALIBRATION`, `CAL_AT_SETTLEMENT`, `SEED_CONTRAST`.
