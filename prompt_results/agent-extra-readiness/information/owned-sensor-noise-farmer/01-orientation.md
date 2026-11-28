# Stage 1 — Orientation

Observation surfaces the sensor catalog, buy_sensor and the sensor NAV line. **Works.** [source-verified]

- `get_sensors` publishes `activeSensors(info.sensors)`, expired records and `SENSOR_CATALOG` (`src/farmbench/tools/registry/info-economy.ts:379-402`); `buy_sensor` is registered in `infoEconomyToolEntries` (`registry.ts:136`).
- `get_observation` joins info views including sensors (`src/farmbench/engine/observe-views.ts`); NAV status publishes `nav.sensors` (`src/farmbench/tools/registry/observability.ts:1231`).
- Design intent: `lat.md/information-programs.md#Sensors and subscriptions`, `lat.md/land-water.md#Farm utilities`. [committed-artifact]

Verdict: agent can see purchasable hardware, published noise multipliers and enabling tool.
