# Forecast-skill auditor farmer — agent-readiness audit

Lens: forecast intervals and skill scoring cover everything the docs promise, including price forecasts. Persona: an AI agent running one fixed-seed 365-day season through the public tool surface (no live model provider).

**Verdict: READY-WITH-GAPS.** Price forecasts are accepted and scored against recorded closes, interval coverage covers weather and price, and both the submission and calibration tools are live. Gaps: verification resolves weather without the run's persisted climate regime (the optional parameter is never passed), the weather scoring branch is not exhaustive over the variable union, and submission ids collide once the 500-record cap is reached.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Forecast bands, `submit_forecast` and `get_forecast_calibration` are surfaced. |
| 2 | Weather interval | [02-weather-interval.md](02-weather-interval.md) | Intervals are p10/p50/p90 at 1.28155σ; error grows with horizon. |
| 3 | Interval type | [03-interval-type.md](03-interval-type.md) | `ForecastInterval` carries p10/p50/p90 plus optional variable identity. |
| 4 | Variable scope | [04-variable-scope.md](04-variable-scope.md) | Two same-named `ForecastVariable` types; the submission path uses the price-inclusive one. |
| 5 | Submission | [05-submission.md](05-submission.md) | `submit_forecast` accepts price with a crop subject. |
| 6 | Calibration report | [06-calibration-report.md](06-calibration-report.md) | Scores price against closes, but weather truth ignores the climate regime. |
| 7 | Decision effect | [07-decision-effect.md](07-decision-effect.md) | Skill is a readout; no NAV or work-order consequence. |
| 8 | Evidence and settlement | [08-evidence-settlement.md](08-evidence-settlement.md) | Deterministic; no committed counterfactual. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact; **runtime-probed** = executed here (none; no targeted test was indispensable); **historical** = CHANGELOG/lat.md past change.
