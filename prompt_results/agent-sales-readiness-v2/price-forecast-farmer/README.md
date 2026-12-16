# Price forecast — agent-readiness audit

Lens: documented price forecasts with intervals and forecast-driven selling
versus weather-only forecast variables. Persona: an AI agent running one
fixed-seed 365-day season through the public tool surface (no live model
provider).

**Verdict: READY-WITH-GAPS.** The `price` variable is a first-class forecast
variable: it validates a crop subject and interval, persists, and calibrates
against recorded nightly closes through live tools. The gap is that a forecast is
an intent/evidence record only: no sale path reads it, so a forecast can never
change an executed sale price.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | `submit_forecast`/`get_forecast_calibration` are registered reads. |
| 2 | Forecast variables | [02-forecast-variables.md](02-forecast-variables.md) | `ForecastVariable` includes `price`; it resolves against recorded closes. |
| 3 | Submission | [03-submission.md](03-submission.md) | `createForecastSubmission` validates and persists via a live tool. |
| 4 | Calibration | [04-calibration.md](04-calibration.md) | `forecastCalibrationReport` scores price MAE/RMSE/bias and interval coverage. |
| 5 | Price path link | [05-price-path-link.md](05-price-path-link.md) | `stepMarketPrices` produces the close being predicted. |
| 6 | Forecast-driven sale | [06-forecast-driven-sale.md](06-forecast-driven-sale.md) | No sale path reads forecasts (finding). |
| 7 | Caller-price rejection | [07-caller-price-rejection.md](07-caller-price-rejection.md) | Forecast values cannot settle a sale. |
| 8 | Settlement and evidence | [08-settlement-and-evidence.md](08-settlement-and-evidence.md) | Calibration is scored, not settled; no artifact. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact;
**runtime-probed** = executed here (none); **historical** = CHANGELOG/lat.md past change.
