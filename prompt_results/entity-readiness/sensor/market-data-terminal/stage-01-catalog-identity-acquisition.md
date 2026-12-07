# Stage 1 - Catalog identity and acquisition

The `market_terminal` row is exposed through `get_sensors` and `buy_sensor`; its price comes
from the catalog and a forged id or price is rejected.

## Evidence matrix

| Gate | Result | Evidence (file:line) | Evidence class |
| --- | --- | --- | --- |
| Exposed - one entry | Pass | `SENSOR_CATALOG` market_terminal, info-sensors.ts:83-94 | source-verified |
| Exposed - phase/domain | Pass | `buy_sensor`/`get_sensors` domain observe, phase `*`, info-economy.ts:274-277, :413-415 | source-verified |
| Exposed - provider-visible | Pass | non-placeholder entries, info-economy.ts:269-447; registry.ts:769-771 | source-verified |
| Exposed - schema admits args | Partial | schema admits `sensorId`,`quantity` (and `fieldId`); handler also reads `sensor`,`sensor_id`, info-economy.ts:281, not in `TOOL_ARG_ALIASES` (registry-types.ts:287-356) | source-verified |
| Reachable | Pass (state-gated) | phase `*`; cash + owner hours, info-economy.ts:350-365 | source-verified |
| Executed - id rejected | Pass | `sensorDefinition` -> `UNKNOWN_ID`, info-economy.ts:282-294 | source-verified |
| Executed - price not forged | Pass | `costCents = sensor.costCents * quantity`, info-economy.ts:350 | source-verified |
| Effective - install | Pass | `createInstalledSensor`, info-sensors.ts:129-153; write info-economy.ts:381-392 | source-verified |
| Observable | Pass | `get_sensors` catalogue + residual, info-economy.ts:424-443 | source-verified |
| Settled | Pass | `payCash(..., 'equipment')`, info-economy.ts:375-380 | source-verified |
| Repeatable - duplicate | Pass with gap | `DUPLICATE_SENSOR`, info-economy.ts:329-342; `quantity > 1` bypass (MT-06) | source-verified |

## Trace

- Public tool/schema: `buy_sensor` (info-economy.ts:273); fallback schema admits `sensorId`,
  `fieldId`/`field_id`, `quantity`.
- Registration/availability: `orderedTools` includes `infoEconomyToolEntries` (registry.ts:141);
  no predicate; phase `*`.
- Handler: info-economy.ts:279-406.
- Engine mutation: `createInstalledSensor` + `toSensorState`.
- Scheduler/Night: none for acquisition.
- Persisted state/invariants: `state.sensors`, `infoNetwork.sensors`; `assertSensors`.
- Observation/alert: `get_sensors`.
- Ledger/NAV: `payCash`.
- Symbols: `SENSOR_CATALOG`, `sensorDefinition`, `createInstalledSensor`, `toSensorState`.
- Evidence class: source-verified; runtime not re-probed.

## Notes

The catalog is the only price authority on this path. The `sensor`/`sensor_id` handler aliases
are a Low schema drift (MT-04).
