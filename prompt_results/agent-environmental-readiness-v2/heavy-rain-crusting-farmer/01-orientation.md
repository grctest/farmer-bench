# Orientation

## Scope

`get_field_status`, `get_climate`, rainfall and soil state; does the agent see recent rain, soil temperature, and trafficability before planting?

## What works

- `get_field_status` is registered in [`observabilityToolEntries`](../../../src/farmbench/tools/registry/observability.ts) and returns the full pre-plant read on seed 1 day 1: `soilTempC`, `soil.waterMm`, `soil.texture`, `trafficable`, `trafficabilityReason`, `waterFilledPoreSpace`, `rainMmLast24h`, `rainMmLast48h`, `seasonPrecipMm`, `seedbedPrepared`, `seedbedQuality`, `seedbedCurrentYear`, `crustLossPct`, `emergedPlantsPerAcre`, `targetPlantsPerAcre` and `replantRecommended` (the last four are `null` until a stand exists). *runtime-probed, source-verified.*
- `get_weather_forecast` (registered in [`observeToolEntries`](../../../src/farmbench/tools/registry/observe.ts)) returns up to seven days of point forecasts with p10/p50/p90 bands. Seed 1 day 1 returned 7 days with `bandDetail: "coarse"`; a `weather_premium` subscription widens to detailed bands. *runtime-probed.*
- `get_observation` publishes weather, climate, alerts, work orders and the field list; `get_climate` reports the multi-year regime (empty during neutral year zero, as documented). *runtime-probed.*
- Trafficability is computed from real soil water by [`soilTrafficabilityReason`](../../../src/farmbench/engine/soil.ts#L466) and surfaced verbatim. On seed 1 the field was `trafficable: false, reason: "saturated"` on days 55–60 after rain. *runtime-probed.*

## What is broken or missing for an AI agent

1. **The orientation read cannot see a crusting risk before it happens.** `get_field_status` has no forecast or upcoming-rain field and `get_weather_forecast` is a separate tool reading a different regional point forecast; there is no field-level “crust risk” advisory naming the 25 mm / 48 h threshold. An agent planning against crusting has to combine rainfall, soil texture and correlating forecasts itself. *source-verified.*
2. **The advertised `include_zones` argument is rejected by the generated schema.** `get_field_status`'s handler reads `input['include_zones']` and the description documents it, but the provider schema rejects it with `VALIDATION_ERROR: must NOT have additional properties`. Zone rows are in fact returned by default (`includeZones = input['include_zones'] !== false`), so the argument is both advertised and unusable. *runtime-probed.*
3. **`get_climate` rejects any argument**, including harmless `fieldId`, with `VALIDATION_ERROR`. *runtime-probed.*
4. **Zone stands are not summarised in field status.** With the default zoned field (`zones: [Z-01, Z-02]`), `field.cropStand` is `null`. The zone row projection only carries `zoneId`, `acres`, `cropId`, `stage`, `yieldPotentialPct` and `prescriptionsPending`. It does not publish `emergedPlantsPerAcre`, `crustLossPct`, `targetPlantsPerAcre`, `replantRecommended`, `soilTempC`, `trafficable` or `trafficabilityReason` per zone. *source-verified, runtime-probed.*
5. **Top-level `crustLossPct`, `emergedPlantsPerAcre`, `replantRecommended` are null for every zoned field**, so an agent citing the field read (without looking at zone state) sees no crop population at all. *runtime-probed.*

## Fixes

- Add `include_zones` to the generated provider schema for `get_field_status` (`src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME`) and add an explicit `zones` projection with stand telemetry per zone.
- Publish a `crustRisk` advisory on the field read when `soil.texture` is `loam`/`clay_loam` and the next 48 h forecast p50 or p90 exceeds 25 mm, citing `manage_work_windows` / `get_weather_forecast` as enabling tools.
- Make `get_climate` ignore/echo unknown args instead of failing the schema (or close its schema to `{}` explicitly).
- For zoned fields, roll zone stands up into field-level `emergedPlantsPerAcre`/`crustLossPct`/`replantRecommended` when a single crop occupies the field so the existing top-level fields are meaningful.

## Evidence

- Evidence classes: `runtime-probed`, `source-verified`.
- Probe: seed 1, day 1 and days 47–60; `get_field_status`, `get_weather_forecast`, `get_climate` and `get_replant_advice` calls.
- Related docs: [`lat.md/weather.md`](../../../lat.md/weather.md) (Forecasts, Work windows), [`lat.md/spatial-realism.md`](../../../lat.md/spatial-realism.md) (Field zones), [`lat.md/crops.md`](../../../lat.md/crops.md) (Planting timing and weather losses).

