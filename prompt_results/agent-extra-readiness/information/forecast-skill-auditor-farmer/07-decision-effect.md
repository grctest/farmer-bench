# Stage 7 — Decision effect

Does a forecast change a work order or marketing decision with observable value?

## What works

- Harvest work orders derive a frost gate from seeded forecasts: `forwardHarvestForecastMinC` (`src/farmbench/tools/registry-work-order-harvest.ts:69-89`) calls `forecastWeatherWithConfidence` for horizons 0..4 and uses the coldest `point.tMinC`; the comment at lines 63-68 states it is derived from seeded truth, never caller-supplied. This is a real work-order gating input. **[source-verified]**
- `buildObservation` and alerts surface forecast values (`src/farmbench/engine/observe-views.ts:1966`, `src/farmbench/engine/observe-alerts.ts:1161,1190,1800`), so an agent can time fieldwork. **[source-verified]**
- `submit_forecast` explicitly states forecasts "never change farm physics" (`info-economy.ts:1026`); the skill report is scored evidence, not a settlement input. **[source-verified]**

## What is broken / missing

- The submission/calibration seam itself has no decision effect: `forecastCalibrationReport` output is returned as data only; no work order, price or input rate consumes it. That is consistent with "skill scoring" as an evidence artifact, but the stage-7 requirement of a decision effect is only met by the *weather outlook*, not by the submitted forecast or its score. **[source-verified]**

## Fix

Either publish the forecast skill score as a bounded input to marketing-plan coherence scoring (without letting it move settlement), or document explicitly that calibration is evidence-only and exclude it from decision-effect claims.
