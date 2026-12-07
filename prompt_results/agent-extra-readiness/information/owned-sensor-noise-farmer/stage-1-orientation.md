# Stage 1 — Orientation

Do observation tools surface purchasable sensors, their noise effect and the `buy_sensor` enabling tool?

## Evidence matrix

| Check | Result | Evidence |
| --- | --- | --- |
| Catalog with noise multipliers readable | Yes | `get_sensors` `src/farmbench/tools/registry/info-economy.ts:412-446`; `SENSOR_CATALOG` `src/farmbench/engine/info-sensors.ts:34-95` |
| `buy_sensor` enabling tool named | Yes | `get_info_value` pricing `enablingTool: 'buy_sensor'` `src/farmbench/tools/registry/info-value.ts:158-163` |
| Active sensors listed | Yes | `info-value.ts:124` via `activeSensors` |
| Owned sensors in `buildObservation` status view | **No** (Low, F4) | `src/farmbench/engine/observe.ts:3025-3074` infoView has subscriptions/advice only |

## Trace

- Tool/schema: `get_sensors` (`info-economy.ts:412`), `get_info_value` (`info-value.ts:46`).
- Registration/availability: `infoEconomyToolEntries` merged at `tools/registry.ts:141`.
- Handler: reads `info.sensors` and `SENSOR_CATALOG`.
- Observation/alert: catalog and residual by sensor id returned (`info-economy.ts:429-442`).
- Evidence class: source-verified.

Verdict: Mostly functional; the compact observation view omits sensors, but dedicated reads expose them.
