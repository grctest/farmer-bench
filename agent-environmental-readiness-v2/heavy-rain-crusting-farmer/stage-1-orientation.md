# Stage 1 — Orientation

**Design intent.** `lat.md/crops.md#Crops and soil` and `lat.md/weather.md#Weather and climate` say the agent reads recent rain, soil temperature and trafficability before planting; `lat.md/tool-domains.md#Schema fallbacks` requires the reads to be expressible through generated tool schemas.

**Exposed / reachable / functional**

- `get_field_status` (`src/farmbench/tools/registry/observability.ts:184`) returns `soilTempC`, `soil.texture`, `rainMmLast24h`, `rainMmLast48h`, `seasonPrecipMm`, `trafficable`, `trafficabilityReason`, `waterFilledPoreSpace` (`observability.ts:246-282`). These are real state fields advanced by the live tick (`src/farmbench/engine/agronomy.ts:817`, `src/farmbench/engine/soil.ts#isTrafficable` :575, `#soilTrafficabilityReason` :410).
- `get_weather_forecast` (`src/farmbench/tools/registry/observe.ts:421`) calls `forecastWeatherWithConfidence` (`src/farmbench/engine/weather.ts:553`) and returns 1-7 day point forecasts with p10/p50/p90 bands; schema key `days` is generated (`src/farmbench/tools/input-schema-fallbacks.json`).
- `buildObservation` (`src/farmbench/engine/observe.ts:1179`) publishes a compact `weather` view (`observe-views.ts:1000-1051`) and the `fields` view with WFPS and trafficability reason (`observe-views.ts:1139-1183`), so a text-only agent sees the rain-prone window without an extra tool call.

**Broken / missing for an AI agent**

- The crust accumulator used by settlement is *not* the observed 48 h rain: `cropWeatherStress` builds `stand.crustRain48hMm` from `prev*0.875 + weather.precipMm/4` (`src/farmbench/engine/crop-zones.ts:1279-1282`) and ignores `field.rainMmLast48h` that `get_field_status` shows. The agent therefore reads a rain value that is not the one the engine uses for crusting.
- `get_replant_advice` mixes sources — `field.rainMmLast48h ?? stand.crustRain48hMm` (`observability.ts:1288-1292`) — so the advisory can disagree with the settlement accumulator.

**Fix.** Pass `field.rainMmLast48h` (or a single shared accumulator) into `cropWeatherStress` and make `get_replant_advice` read that same field, so perception and settlement use one rain signal.
