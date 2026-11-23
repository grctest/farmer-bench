# Stage 1 — Orientation

What an agent can see before it decides to buy a sensor: exposed tools, the advertised hardware, and the status view.

## Intent (docs)

`lat.md/information-programs.md#Sensors and subscriptions` says `SENSOR_CATALOG` defines hardware, `createInstalledSensor` installs it, and `sensorNoiseMultiplier` reduces error; it promises information is "priced" so "better fidelity costs money or labor." `lat.md/land-water.md#Farm utilities` says `sensorIrrigationAdvice` proposes a pass from a bounded, seeded reading whose error shrinks when an active soil probe is installed. `lat.md/weather.md#Forecasts` says forecasts carry intervals and confidence for planning under uncertainty. `lat.md/tools.md#Tool registry` says one immutable catalog declares every tool and `availableToolsForState` filters by phase/state.

## Reality (code + probe)

**Exposed and reachable.** The registry contains 408 tools on the final re-run (it was 405 on the first run; parallel agents added unrelated tools during the audit); the sensor slice is present: `buy_sensor`, `get_sensors`, `list_sensors`, `get_value_of_information`, `scout_field_visit`, `get_weather_forecast`, `schedule_irrigation`, `set_variable_irrigation`, `submit_forecast`, `get_forecast_calibration`. Live wiring: `src/farmbench/tools/registry.ts:44,119` spreads `infoEconomyToolEntries` into `TOOL_REGISTRY`; `src/farmbench/tools/registry/crop-animal-expansion.ts:230` registers `schedule_irrigation`; `src/farmbench/tools/registry/observe.ts:412` registers `get_weather_forecast`.

**Catalog visible via tools, but two catalogs exist.** `get_sensors` returns `catalogue` with 5 entries and their `noiseMultiplier` (0.72 / 0.62 / 0.60 / 0.50 / 0.70). But the validated JSON catalog at `src/farmbench/catalog/data/sensors/sensors.json` has only 3 entries, different prices (45,000 / 180,000 / 220,000¢) and different kinds (`soil_moisture`, `weather_station`, `yield_monitor`). `loadSensorCatalog` (`src/farmbench/catalog/sensors.ts:9`) is called by `src/farmbench/catalog/loader.ts:230` and exported publicly (`src/farmbench/public/catalog.ts:133`), but its rows are only used for cross-reference validation and bundle hashing (`loader.ts:305,355,382`) — never by `buy_sensor`, `sensorNoiseMultiplier`, or scoring. The agent is oriented to the hardcoded catalog, not the catalog-backed one.

**Status view omits the sensor story.** `get_observation` succeeds, and `finance.navCents` is present inside `finance`, but the observation has **no** top-level `sensors` key, no `sensorCapitalCents` key, and no forecast key (probe: `hasSensorsKey:false`, `hasSensorCapitalKey:false`, `hasForecastKey:false`; key list includes `fields`, `herds`, `finance`, `workOrders`, `opportunities`, `deadlines`, ...). Live builder: `src/farmbench/engine/observe.ts#buildObservation`.

**A description over-promises.** `get_sensors`'s description says it returns "the current observation-noise multiplier by focus," but the observed `dataKeys` are exactly `['catalogue','expired','sensors']` (`src/farmbench/tools/registry/info-economy.ts:373-388`). No computed multiplier is returned. The same information is partially available from `get_value_of_information` (`src/farmbench/tools/registry/info-value.ts:67-109`), which is explicitly "descriptive only."

## Verdict

Partially works: the enabling tools and hardware catalog are genuinely exposed and reachable, so orientation is not blocked. Broken for agentic use: the agent cannot see owned sensors or the sensor NAV line in its status view, the one tool that claims to show noise multipliers does not, and two disagreeing catalogs sit behind the same concept. See findings F4, F5, F2.
