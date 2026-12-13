# Stage 1 - Orientation

Question: does the agent see frost-tender crops, stage and forecast night lows?

## Tools and reads

- `get_field_status` / `get_fields` (`tools/registry/observability.ts`): crop id, stage, stand quality, `frostDamagePct`, perennial-block view, and per-field trafficability.
- `get_weather_forecast` and the `weather` observation (`observe-views.ts#projectWeatherView`): today's tMin/tMax plus a seeded 3-day outlook band, work windows and heat-dome/streak fields. Forecasts carry temperature intervals (`weather.ts#forecastWeather`).
- `get_field_microclimate`: the persisted profile (frost pocket offset, elevation), local versus regional weather, and work-window verdict. Frost-pocket offsets are bounded by `FROST_POCKET_OFFSET_LIMIT_C` (3 C).
- `get_climate`: the multi-year regime (a cool regime shifts temperature down).
- `manage_water_ops status` (`tools/registry/water-operations.ts`): pending frost arms for the night, their target day, and active frost guards with `survivalFactor`.
- Frost-tender identity is not published directly: `FROST_TENDER_CROPS` and `FROST_CROP_HARDINESS_C` are engine tables, and the tools do not return "this crop is tender, hardiness +2 C". The agent must infer it from the crop guide/description.

## What works

- The stage and frost damage already taken are visible.
- Forecast lows and the 3-day outlook are visible (seeded).
- Pending arms and live guards are visible through the water-ops status action.

## Gaps

- No tool publishes the tender-crop list or per-crop hardiness, so an agent cannot plan the frost chain from the public surface without external knowledge.
- The observation does not carry frost guard state; the agent must know to call `manage_water_ops status` (FC-10).
- The forecast is regional; the field's frost pocket appears only in the microclimate tool, and the arm/harvest gates do not use it (FC-05).

## Stage verdict

Exposed: partially. Reachable: yes. Functional: reads exist but the frost-specific decision data is scattered and incomplete.
