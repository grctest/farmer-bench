# Stage 1 - Orientation

Can the agent see the forecast submission tools and any published intervals
before planning a sale?

**Verdict: Functional.**

## Evidence matrix

| Element | Detail | Evidence |
|---|---|---|
| Submission tool | `submit_forecast` accepts tMaxC, tMinC, precipMm, rainProbability or price | `src/farmbench/tools/registry/info-economy.ts:1152-1160` |
| Calibration tool | `get_forecast_calibration` reports MAE/RMSE/bias/Brier and interval coverage | `src/farmbench/tools/registry/info-economy.ts:1331-1374` |
| Value tool | `get_value_of_information` reports all-variable coverage plus a price `actual` | `src/farmbench/tools/registry/info-value.ts:118-210` |
| Marketing slice | forecasts with p10/p90, horizon and resolved flag | `src/farmbench/engine/observe-views.ts:1553-1567` |
| Marketing observation | `enablingTool: 'get_forecast_calibration'` | `src/farmbench/engine/observe.ts:610-616` |
| Design intent | plans and forecast submissions record intent and measure accuracy | `lat.md/marketing-channels.md#Marketing plans` |

## Trace

All three forecast tools are `*`-phase and listed in the registry, and the
marketing observation points at the calibration tool when forecasts exist.
The submission schema exposes `p10`/`p90` as typed numbers
(`src/farmbench/tools/input-schema-fallbacks.ts:1371`, `:1531`;
`tests/unit/tool-schema-parity.test.ts:79`).

## What works

- Submission, calibration and value-of-information reads are exposed before a
  sale.
- Intervals are typed and reported per variable.

## What is missing

- No published price forecast band is offered to the agent: `PublishedForecastBandDay`
  is weather-only (temperature, rain, ET0, solar, wind, RH)
  (`src/farmbench/engine/observe-alerts.ts:1951-1975`). A price forecast must be
  invented by the agent from the raw close.

## Fix

Publish a price band (spot close +/- the market's own volatility) beside the
weather bands so the agent has a documented interval to reason from.

## Evidence class

source-verified.
