# Stage 1 — Orientation

**Question:** do observation tools surface purchasable sensors, their noise effect and the `buy_sensor` enabling tool?

**Source-verified — partial.** `src/farmbench/tools/registry/info-economy.ts#buy_sensor` (order 79) and `#get_sensors` (79.5) are registered into `TOOL_REGISTRY` (`registry.ts:136`) and dispatched by `runner/dispatcher.ts#findTool`. `get_sensors` publishes `sensors: activeSensors(...)`, `expired`, and `catalogue` (`SENSOR_CATALOG` with published `noiseMultiplier` per device) at lines 387-400. `buildObservation` also surfaces the info network's active sensors through `informationNetworkSnapshot` (`registry/observe.ts:1441`, `info-economy.ts:137`).

**Gap:** the `get_sensors` description promises "the current observation-noise multiplier by focus", but the handler's `data` object contains only `sensors`, `expired` and `catalogue` — no multiplier field, no `enablingTool: 'buy_sensor'`. An agent must compute the multiplier itself from the catalogue and the active list. The tool name `buy_sensor` is discoverable via the registry, but no read names it as the remedy for a noisy reading.

**Verdict:** sensors and catalogue are exposed; the advertised multiplier readout is missing. **Fix:** add `noiseByFocus` computed from `sensorNoiseMultiplier`/`scoutingSensorMultiplier` for each `ScoutingFocus`, plus `enablingTool: 'buy_sensor'`, to the `get_sensors` result.
