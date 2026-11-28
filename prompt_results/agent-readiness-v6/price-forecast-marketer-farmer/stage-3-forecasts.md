# Stage 3 — Forecasts — price-forecast marketer farmer

**Stage verdict: Partially functional.**

Recorded persona parameters (not probed): fixed seed example `--seed 1`, ruleset `standard` (`realism_v1` differences noted separately), default opening scenario, 365-day horizon / 1,460 ticks.

Every row below is labelled **source-verified** or **committed-artifact**; runtime behavior is **not re-probed** in this audit.

## Evidence matrix

| Public tool / action | Exact schema / aliases | Registration & availability | Handler → engine mutation | Scheduler / Night / settlement | Observation / recovery | Evidence class & source |
|---|---|---|---|---|---|---|
| `submit_forecast variable=price` | variable, subject, target date, value | infoEconomyToolEntries, single entry | `createForecastSubmission` (`marketing-plan.ts:299`) validates and appends bounded records to `info.forecastSubmissions` and `state.forecasts` | replay in `forecastCalibrationReport` (:398) | preview reports MAE/RMSE/bias | source-verified |
| `get_forecast_calibration` | read-only | infoEconomyToolEntries | deterministic replay against recorded market closes | no ledger or sale consumer | seed fallback `'farmbench'` for direct callers | source-verified |

## Complete trace

Submission validates subject/date/value and retains a bounded history; replay uses the same catalog/seasonal price path as live markets, so an inaccurate forecast produces worse MAE/RMSE/bias. The score has no consumer beyond `info-value.ts:109` and `info-economy.ts:1146,1195`; `scoreFarmRun` reads no calibration field. PFM-02 and PFM-04 are raised here.

## Findings raised in this stage

- **PFM-02 (Medium) — calibration is descriptive-only.**
- **PFM-04 (Low) — preview seed fallback, bounded to direct callers.**
