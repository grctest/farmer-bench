# Stage 1 - Orientation

Verdict: **works**. The purchasable catalog, the noise effect and the enabling
tools are all reachable from observation reads.

## What the stage promises

Observation tools should surface purchasable sensors, their noise effect and the
`buy_sensor` enabling tool.

## What the code does

- `src/farmbench/tools/registry/info-economy.ts#infoEconomyToolEntries`:
  - `buy_sensor` (order 79, lines 274-410) is the enabling tool.
  - `get_sensors` (order 79.5, 411-455) returns active sensors, expired
    sensors, the full `SENSOR_CATALOG`, `catalogAuthority`, and residual values
    per sensor id.
  - `get_info_network` (in `observe.ts:1519-1531`) returns
    `informationNetworkSnapshot` with the sensor catalog in `catalogue`
    (`info-economy.ts:130-140`) and active sensors.
- `src/farmbench/engine/info-sensors.ts#SENSOR_CATALOG` (34-95) publishes each
  device's cost, install hours, coverage, lifetime and noise multiplier.
- Observation projection: `src/farmbench/engine/observe.ts#buildObservation`
  info slice publishes subscription data and `enablingTool: 'subscribe'`
  (3430-3525); sensor multipliers surface through the advice read and
  `get_weather_forecast`.

## What works

- An agent can discover every device, its price and its published noise
  multiplier before buying (`get_sensors` catalogue).
- `buy_sensor` and `subscribe` are named as enabling tools where relevant.

## Notes

- The info slice itself does not list owned sensors or their multipliers; the
  agent must call `get_sensors`/`get_info_network`. That is a read, not a
  blocker.
- Runtime: **not re-probed**.
