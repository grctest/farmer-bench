# Forecast-skill-auditor farmer audit

Lens: forecast **intervals and skill scoring cover everything the docs promise, including price forecasts**.

## Overall verdict

**Partially functional** (source-verified). Price forecasts are implemented end-to-end in the current code, so the prompt's "suspected dead seam" (a weather-only `ForecastVariable`) is **historical and no longer reproduced**. Two correctness defects remain in how forecasts are scored: weather truth ignores the target year and climate regime, and one legacy coverage readout scores price intervals against a weather proxy.

- Technical result: `ForecastVariable` includes `price` (`info-state.ts:128-133`); `submit_forecast` accepts and validates price submissions; `forecastCalibrationReport` resolves price against recorded market closes. Scoring truth is inconsistent with the live weather path.
- Economic result: a forecast is advisory and cannot change farm physics, but a mis-scored forecast misleads the agent's marketing/agronomy decisions. Since scoring can use the wrong series, the skill signal is not yet trustworthy.

Runtime is **not re-probed** (no dispatcher probe authorized).

## Fixed evidence setup

Seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime marked **not re-probed**.

## Index

| Doc | Stage | Verdict |
|---|---|---|
| [stage-1-orientation.md](stage-1-orientation.md) | Orientation | Functional |
| [stage-2-weather-interval.md](stage-2-weather-interval.md) | Weather interval | Functional |
| [stage-3-interval-type.md](stage-3-interval-type.md) | Interval type | Functional |
| [stage-4-variable-scope.md](stage-4-variable-scope.md) | Variable scope | Functional |
| [stage-5-submission.md](stage-5-submission.md) | Submission | Functional |
| [stage-6-calibration-report.md](stage-6-calibration-report.md) | Calibration report | Partially functional |
| [stage-7-decision-effect.md](stage-7-decision-effect.md) | Decision effect | Functional (weather), advisory (price) |
| [stage-8-evidence-and-settlement.md](stage-8-evidence-and-settlement.md) | Evidence and settlement | Not verifiable |
| [findings-and-fixes.md](findings-and-fixes.md) | Findings | 2 Medium, 2 Low |
| [verification.md](verification.md) | Verification | — |
