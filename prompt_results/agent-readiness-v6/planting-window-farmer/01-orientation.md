# 1. Orientation — Partially functional

Seed/ruleset/horizon: not re-probed / single baseline / 365d. All claims source-verified unless noted.

| Tool/schema | Registration/availability | Handler | Mutation | Night caller | Persisted state | Observation | Ledger/NAV | File:symbol | Evidence | Gate verdict |
|---|---|---|---|---|---|---|---|---|---|---|
| get_field_status `*` | observabilityToolEntries, phase `*` | field status builder | read-only | agronomy tick writes stand/soil | soil temp, GDD, predictedFloweringDay | field observation | none (read) | tools/registry/observability.ts:458; engine/phenology.ts#predictedFloweringDayFor:23 | source-verified | Exposed/Reachable pass |
| get_field_microclimate `*` | observability, `*` | microclimate read | read-only | none | frost exposure/profile | microclimate view | none | observability.ts:2269 | source-verified | pass |
| get_weather_forecast `*` | observeToolEntries, `*` (observe.ts:506) | forecastWeather (perturbed truth, horizon≤7) | read-only | weather generator | seeded daily weather | forecast bands | none | engine/weather.ts#forecastWeather (lat weather#Forecasts) | source-verified | pass |
| get_crop_guide `*` | observability:1565, `*` | getCropGuide | read-only | none | catalog windows | bulletin + stageAliasMap | none | observability.ts#getCropGuide | source-verified | pass |
| get_replant_advice `*` | observability:2611, `*`, order1.95 | getReplantAdvice invoke:2621 | read-only | cropWeatherStress writes crust/replantRecommended | stand.plantingDay, crustRain48hMm, emergedPlantsPerAcre | returns crustLossPct, trigger, feasible | none | observability.ts#getReplantAdvice; engine/crop-zones.ts#cropWeatherStress:1545 | source-verified | partial (see findings V28-03/04) |

Trace: TOOL_REGISTRY duplicate-name guard (registry.ts:641-650) → providerVisibleTools=nonPlaceholderTools (771) → availableToolsForState phase+prerequisite (745) → validateToolArgs/normalizeToolArgKeys (tool-validation.ts:106, dispatcher.ts:1362) → invokeTool (dispatcher.ts:967). Orientation reads are live and state-derived; GDD/soil-temp/predicted flowering observable before deadline via field status + plantingWindowsForCrop in plant result (registry-work-order-planting.ts:1529).

Gaps: get_replant_advice description still says "Accepts … plantingDay" (observability.ts:2620) but handler now ignores caller plantingDay/rainMmLast48h, echoes ignoredArgs (2632-2636) — doc drift, not caller-trust. enablingTool:'plant' (2684) is not a registered tool name (plant_field is; ENABLING_TOOL_NAME_ALIASES has no plant entry, engine/enabling-tool-aliases.ts:1-5).
