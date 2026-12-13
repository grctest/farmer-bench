# Forecast-skill-auditor farmer - fresh audit

Lens: forecast intervals and skill scoring cover everything the docs promise,
including price forecasts.

Method: source-only audit against `lat.md` (non-test docs) and the current
source tree. No app run, no dispatcher probe, no live provider: every claim is
file/symbol-verified with a live-caller chain, and runtime behavior is marked
**not re-probed** (batch rules). Persona: an AI agent on a fixed seed that reads
weather intervals, submits weather and price forecasts and checks calibration.

Target: `prompt_results/agent-extra-readiness/information/forecast-skill-auditor-farmer/`

## Verdict

Price forecasts are supported: `ForecastVariable` includes `price`, the
submission tool validates a crop subject and the calibration report scores it
against recorded closes - the older "weather-only" suspicion is resolved. The
remaining defects are correctness gaps: forecasts and calibration truth are
resolved under different climate regimes, `state.forecasts` records are never
resolved so outcome views are dead, and a same-day target can be scored after
the weather is already known.

## Stage documents

| Stage | Document | Verdict |
|---|---|---|
| 1 Orientation | [01-orientation.md](01-orientation.md) | works |
| 2 Weather interval | [02-weather-interval.md](02-weather-interval.md) | works, regime mismatch |
| 3 Interval type | [03-interval-type.md](03-interval-type.md) | works |
| 4 Variable scope | [04-variable-scope.md](04-variable-scope.md) | works (price included) |
| 5 Submission | [05-submission.md](05-submission.md) | works, same-day gap |
| 6 Calibration report | [06-calibration-report.md](06-calibration-report.md) | works, regime mismatch |
| 7 Decision effect | [07-decision-effect.md](07-decision-effect.md) | partial - outcome view dead |
| 8 Evidence and settlement | [08-evidence-and-settlement.md](08-evidence-and-settlement.md) | partial - not re-probed |

Findings: [findings-and-fixes.md](findings-and-fixes.md).

## Shared context

- Forecast intervals: `src/farmbench/engine/weather.ts#forecastWeatherWithConfidence`
- Variable identity: `src/farmbench/engine/info-state.ts#ForecastVariable`,
  `src/farmbench/engine/weather.ts#ForecastInterval`
- Submission: `src/farmbench/tools/registry/info-economy.ts` (`submit_forecast`)
- Calibration: `src/farmbench/engine/marketing-plan.ts#forecastCalibrationReport`
- Design docs: `lat.md/weather.md#Forecasts`,
  `lat.md/marketing-channels.md#Marketing plans`
