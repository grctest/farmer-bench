# Stage 1 - Orientation

Can the agent see the forecast submission tools and any published intervals
before planning a sale?

**Verdict: Fully functional.**

## Evidence matrix

| Element | Detail | Evidence |
|---|---|---|
| Submit tool | `submit_forecast` (domain observe, phase `*`) | `src/farmbench/tools/registry/info-economy.ts:1143-1311` |
| Calibration tool | `get_forecast_calibration` | `info-economy.ts:1314-1358` |
| Value-of-information tool | `get_value_of_information` (coverage, actual) | `src/farmbench/tools/registry/info-value.ts:46-194` |
| Registration | `infoValueToolEntries` spread | `src/farmbench/tools/registry.ts:142` |
| Valid subjects | crops with a positive market quote | `marketing-plan.ts:84-102`, `info-economy.ts:1176-1189` |
| Description | accepts tMaxC/tMinC/precipMm/rainProbability/price | `info-economy.ts:1150-1151` |

## Trace

The agent can call `submit_forecast` with `variable: 'price'`, a crop subject, a
target day, a value and optional p10/p90, then read `get_forecast_calibration`
for MAE/RMSE/bias/coverage. `get_value_of_information` shows interval coverage
across all variables and the realized `actual` for the latest verified price
forecast.

## What works

- Submission and calibration are both exposed and reachable before a sale.
- Allowed subjects are disclosed on a bad subject.

## What is missing

- No published "current close / recent closes" read is bundled into the forecast
  tool; the agent must fetch market data separately to form an interval.

## Fix

Include the latest recorded close and a short close history for the chosen
subject in the `submit_forecast` response so intervals can be formed in one call.

## Evidence class

source-verified.
