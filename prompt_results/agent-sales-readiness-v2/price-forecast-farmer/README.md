# Price-forecast farmer - agent sales readiness audit

Lens: documented price forecasts with intervals and forecast-driven selling
versus weather-only forecast variables. Fixed evidence setup: seed 1
(`--seed 1`), current ruleset, standard opening scenario, horizon 365 days.
Runtime is **not re-probed**; every claim is source-verified.

## Overall verdict

**Partially functional.**

- Technical result: the forecast subsystem is real and covers price.
  `ForecastVariable` includes `'price'` (`src/farmbench/engine/info-state.ts:128-133`),
  `submit_forecast` validates and persists price forecasts with intervals
  (`src/farmbench/engine/marketing-plan.ts:331-421`,
  `src/farmbench/tools/registry/info-economy.ts:1152-1327`), and
  `forecastCalibrationReport` scores them against recorded evening closes
  (`marketing-plan.ts:465-617`). `stepMarketPrices` produces the close the
  forecast predicts (`src/farmbench/engine/markets.ts:574-647`).
- Economic result: forecasts are advisory. No sale path reads a forecast, a
  calibration score or a marketing-plan target; accurate forecasting changes
  no price, fee, reward or buyer standing beyond the agent's own timing
  decision. The persisted public forecast records also never resolve, and the
  500-entry ring can mint duplicate ids.

Counts: Critical 0, High 1, Medium 2, Low 3 (see
[findings-and-fixes.md](findings-and-fixes.md)).

## Files

- [stage-1-orientation.md](stage-1-orientation.md)
- [stage-2-forecast-variables.md](stage-2-forecast-variables.md)
- [stage-3-submission.md](stage-3-submission.md)
- [stage-4-calibration.md](stage-4-calibration.md)
- [stage-5-price-path-link.md](stage-5-price-path-link.md)
- [stage-6-forecast-driven-sale.md](stage-6-forecast-driven-sale.md)
- [stage-7-caller-price-rejection.md](stage-7-caller-price-rejection.md)
- [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)
