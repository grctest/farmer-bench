# Stage 7 — Decision effect

**Question:** does a forecast change a work order or marketing decision with observable value?

## What works

- `src/farmbench/tools/registry-work-order-harvest.ts` consumes forecast point values in the frost gate (`#frostHarvestGate`-style path), so a weather forecast can change whether a harvest work order is admitted. `lat.md/marketing-channels.md#Marketing plans` states plans are intent records, not settlement authority — so the decision effect of a *plan* is correctly bounded, while forecast *skill* is measured separately. **[source-verified]**

## What is broken / missing

- A price forecast cannot change a settlement decision through the calibration channel: `forecastCalibrationReport` publishes error metrics but `marketing-plan.ts` plans are explicitly advisory. No consumer reads a submission's scored value to alter a sale or plant order. This is a design choice in the docs, not a new defect, but it means forecast skill is an evidence metric rather than a decision lever. **[source-verified]**
- No fixed-seed work-order delta was measured (bun unavailable). **[source-verified]**

## How to fix

- If price-forecast skill should drive decisions, add a consumer that reads `get_forecast_calibration` output in a sale-timing tool and records the basis on the work order; otherwise document forecast skill as evidence-only, consistent with `lat.md/marketing-channels.md#Marketing plans`.
