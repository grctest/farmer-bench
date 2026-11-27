# Stage 1 — Orientation

**Verdict: Exposed and reachable for flowering date and weather, but heat-at-bloom and shatter risk are not published as decision signals.** The agent sees a projected flowering day and daily temperature; it cannot see the risk band that would make that date valuable.

## Design intent

`lat.md/crops.md#Planting timing and weather losses` says stage-specific factors price weather damage; `lat.md/weather.md#Forecasts` describes skill-limited outlooks; the persona needs GDD progress, predicted flowering date and a heat/dryness outlook before flowering.

## Traced caller chain

`get_field_status` → `tools/registry/observability.ts:435` → `observe.ts#buildObservation` → `observe-views.ts#projectFieldBlocks:1606-1664` (stand fields at `:2011-2031`); weather view at `:1435-1502`.

## What works (source-verified)

- `FieldObservation` carries `predictedFloweringDay`, `floweringHotDays`, `gddAccrued`, stage and `crop.id` (`observe.ts:794-797`; `observe-views.ts:2023-2028`).
- Weather view carries `tMinC/tMaxC`, `precipMm`, `et0Mm`, `relativeHumidityPct`, a `heatDome` block and work-window statuses (`observe-views.ts:1450-1502`).
- `get_climate` is registered (`advanced-systems.ts:1794`) and the calibrated regime/outlook is engine-backed.

## What is broken / missing for an AI agent (source-verified)

- No `floweringHeatRisk`, `floweringHeatThresholdC`, `daysToFlowering` or `shatterRiskPct` in `FieldObservation`; `floweringHotDays` appears only after hot days have already occurred (`agronomy.ts:1464`), i.e. after the loss window has opened.
- `get_climate` is absent from `input-schema-fallbacks.json#tools`, so generated tool-callers cannot express it; `get_planting_thermal_advice` is in the fallback JSON with no handler (full `src/**` scan).
- No alert source names flowering heat or shatter (`observe-alerts.ts#environmentalReadinessAlerts:919` covers heat generically but not bloom timing).

## How to fix

Add `daysToFlowering`, `floweringHeatThresholdC` (from `FLOWERING_HEAT_RULES` via `floweringHeatGroup`), `predictedFloweringHeatRisk` and `shatterRiskPct` to `FieldObservation`, populated from the forecast path in `weather.ts#forecastWeatherWithConfidence`. Register a bloom-risk read tool or extend `get_planting_thermal_advice` so the agent can compare sowing dates before committing. Add `get_climate` to the fallback JSON.
