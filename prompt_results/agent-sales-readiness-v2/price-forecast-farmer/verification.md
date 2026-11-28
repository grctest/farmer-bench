# Verification log — Price-forecast farmer

## Method and boundaries
- Full dispatcher probe **not run**: bun absent, `node src/farmbench/cli.ts` fails on `bun:` imports. Runtime probes use a Node 26 ESM loader with `typescript.transpileModule`; pure-function calls only.
- Fixed seed `1` where accepted. No model provider invoked. No source/test/config/`lat.md`/artifact modified.
- Evidence classes: **source-verified**, **runtime-probed**, **committed-artifact**.

## Probe inventory
| Probe / symbol | Observed result | Evidence class |
|---|---|---|
| `forecastCalibrationReport([price 520 @ day60], clock day 100, seed '1')` | `verified:1, MAE 50, RMSE 50, bias 50, actual 470` | runtime-probed |
| `ForecastVariable` union | includes `price` | source-verified |
| `ForecastSubmission` shape | has `p10`/`p90` | source-verified |
| `marketClosesForDay` implementation | replays `stepMarketPrices(...,'evening',...)` | source-verified |
| `submit_forecast` coverage scope | `intervalCoverageScope:'weather'` | source-verified |
| `fallbackArgKeysFor('sell_spot')` price keys | `priceCents` absent | runtime-probed |

## Committed artifact (not re-run here)
- `docs/reference/scripted-year-baseline.json`: seeds 1/2/3 `profitable:false`.
- Lens row `price-forecast-farmer`: seed 3, cash, `deltaCents:15453`, `pass:true`, no proxy flag; spec is `marketLens` with no forecast submission.

## Now-fixed items confirmed this sweep
- Named seam resolved: `price` forecast variable and replayed-close scoring are live (prior weather-only finding removed).
- `submit_forecast` / `get_forecast_calibration` have registered tool callers.

## Boundaries
- Pure-function replay proves the scoring path, not a dispatched sale; no forecast-driven sale tool exists (F-01).
- Every finding cites a live-caller chain, a named probe, or the artifact row.
