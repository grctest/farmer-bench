# Stage 1 — Orientation

Before planting, the agent needs to see GDD progress, an expected flowering date, a heat/dryness outlook aligned to that date, and any shatter-risk signal before harvest. The read surface for *weather* is healthy, but the *phenological bridge* is missing: `get_field_status` publishes `gddAccrued` and `crop.stage` only, so a forecast heat spike cannot be tied to anthesis, and there is no shatter or heat-risk view anywhere in the observation.

## What works

- `get_field_status` / `get_fields` are registered (`src/farmbench/tools/registry/observability.ts:94-96`) and publish `id`, `acres`, `trafficable`, `soilWaterMm`, `soilTemperatureC`, `gddAccrued`, and crop `id`/`stage`. The `FieldObservation` shape is `src/farmbench/engine/observe.ts:172-190` and the builder at `:667-707`. [[lat.md/tool-catalog#Observation and memory]] [[lat.md/crops#Crop development]]
- `get_weather_forecast` is registered (`src/farmbench/tools/registry/observe.ts:412-414`) and returns seeded `forecastWeatherWithConfidence` intervals including `tMaxC` (`src/farmbench/engine/weather.ts:296-309`); its fallback schema exposes `days` and `field_id` (`src/farmbench/tools/input-schema-fallbacks.json`, `tools.get_weather_forecast`). An agent *can* see a hot window in the raw forecast. [[lat.md/weather#Forecasts]]
- `get_climate` is a live read-only tool (`src/farmbench/tools/registry/advanced-systems.ts:1617`) returning the active regime, bounded history and catalog definition; it uses a hand-written schema rather than a fallback, so its argument surface is complete. The dry/hot regimes apply temperature deltas (`src/farmbench/engine/weather.ts:927-940`). [[lat.md/weather#Climate regimes]]
- `get_observation` (`buildObservation`, `observe.ts:667`, alert assembly `:885-969`) publishes work orders, notices, deadlines, opportunities and ~30 domain alert sources, so orientation generally has a rich prompt surface. [[lat.md/tools#Observations]]

## What is broken or missing for an AI agent

- **No predicted flowering date.** `FieldObservation` (`observe.ts:172-190`) carries a cumulative `gddAccrued` and a present-tense `crop.stage` but no `gddTarget`, no `gddToFlowering`, and no `predictedFloweringDay`. The agent must integrate GDD itself from daily forecasts and guess the catalog `gdd.to_maturity_c_days` (a catalog field consumed at `crop-completion.ts:637`). Section 3 of the prompt asks whether the agent sees a predicted flowering date: it does not.
- **No heat-at-anthesis view.** `buildObservation` has no weather or heat alert source (the list at `observe.ts:935-969` is work orders plus domain alerts; none is agronomic-weather). The forecast exists but is not cross-referenced to `stage === 'flowering'`, so "hot around flowering" is a manual inference, not an observation.
- **No shatter or dryness risk before harvest.** There is no `grainMoisturePct`, `daysPastMaturity`, `shatterRiskPct` or late-dryness alert in `FieldObservation` or `buildObservation`. The only moisture math runs inside harvest settlement (`crop-completion.ts:795-813`), after the decision to harvest is already committed.
- **A heat kill is silent.** `deathCause: 'heat'` is written at `src/farmbench/engine/agronomy.ts:1116` (declared `phenology.ts:38`) but never read by any observation or tool; a stand killed by anthesis heat appears only as `stage: 'failed'` with no reason. The agent cannot distinguish heat kill from frost/drown/hail/drought kill.
- **Calibrated extremes are invisible.** `CALIBRATED_EXTREMES` heat-dome and severe-drought bands (`src/farmbench/engine/calibrated-weather.ts:232-306`) have no production caller and are never projected into an alert; see [stage-4](stage-4-flowering-heat.md) and [stage-5](stage-5-late-dryness-and-shatter.md).

## How to fix

- Extend `FieldObservation` (`observe.ts:172-190`) with `gddTarget`, `gddToFlowering`, `predictedFloweringDay`, `forecastMaxTempCAtFlowering`, `heatRiskPct`, `daysPastMaturity`, `grainMoistureEstimatePct`, `shatterRiskPct` and `deathCause`; populate them in the builder at `:667-707` from `stand.gddAccrued / stand.gddTarget`, crop catalog GDD, `forecastWeatherWithConfidence` and the drydown helpers.
- Add a `floweringHeatAlerts()` / `shatterAlerts()` source to `buildObservation` (`observe.ts:935-969`) with `enablingTool` pointing at `plant_field` (for steering) or `plant_field replant:true` (after a heat kill) and `harvest_field` (before shatter), so the risk surfaces before the loss is locked in. [[lat.md/tool-domains#Schema fallbacks]]
- Surface `soilTrafficabilityReason`-style explanations for the heat path: include `deathCause` and the heat threshold actually applied (`upperTempC`) in the failed-stand observation and in `get_field_status` output.

## Evidence

Source-verified: `observe.ts:172-190,667-707,885-969`; `registry/observability.ts:94-96`; `registry/observe.ts:412-414`; `registry/advanced-systems.ts:1617`; `weather.ts:296-309,927-940`; `calibrated-weather.ts:232-306`; `agronomy.ts:1116`; `phenology.ts:38`; `crop-completion.ts:637,795-813`; `input-schema-fallbacks.json` (`get_weather_forecast`). Runtime dispatcher probe unavailable (environment EIO), see folder README.
