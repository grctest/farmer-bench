# Stage 1 - Catalog identity and acquisition

The `yield_monitor` catalog row is exposed through `get_sensors` and `buy_sensor`; the
purchase price comes from the catalog, and an unknown id is rejected without charging.

## Evidence matrix

| Gate | Result | Evidence (file:line) | Evidence class |
| --- | --- | --- | --- |
| Exposed - exactly one entry | Pass | `SENSOR_CATALOG` `yield_monitor` row, info-sensors.ts:59-70; registry throws on duplicate tool names, registry.ts:645-651 | source-verified |
| Exposed - correct phase/domain | Pass | `buy_sensor`/`get_sensors` domain `observe`, phase `*`, info-economy.ts:274-277, :413-415 | source-verified |
| Exposed - provider-visible | Pass | entries are non-placeholder, info-economy.ts:269-447; `providerVisibleTools` = non-placeholder, registry.ts:769-771 | source-verified |
| Exposed - schema admits args | Partial | fallback schema admits `sensorId`,`fieldId`,`field_id`,`quantity`; handler also reads `sensor`,`sensor_id` (info-economy.ts:281) which are neither in the schema nor in `TOOL_ARG_ALIASES` (registry-types.ts:287-356) | source-verified |
| Reachable | Pass (state-gated only) | phase `*`; no `available`/`prerequisite`; cash + owner-hours checks in handler, info-economy.ts:350-365 | source-verified |
| Executed - id validation | Pass | `sensorDefinition` throws on unknown id, caught to `UNKNOWN_ID` with available list, info-economy.ts:282-294; info-sensors.ts:108-114 | source-verified |
| Executed - price not caller-forged | Pass | `costCents = sensor.costCents * quantity`, info-economy.ts:350; no price argument is read | source-verified |
| Effective - state mutates | Pass | appends `InstalledSensor[]` and `SensorState[]`, info-economy.ts:381-392 | source-verified |
| Observable | Pass | `get_sensors` returns `catalogue`, active, expired and residual map, info-economy.ts:424-443 | source-verified |
| Settled | Pass | `payCash(..., 'equipment')` posts one debit/credit pair, info-economy.ts:375-380; info-common.ts:55-81 | source-verified |
| Repeatable - duplicate guard | Pass with gap | `DUPLICATE_SENSOR` via `duplicateActiveSensor`, info-economy.ts:329-342; but checked once per call while `quantity` may be >1 (info-economy.ts:295-302, :367-374) | source-verified |

## Trace

- Public tool/schema: `buy_sensor` (info-economy.ts:273); fallback closed schema generated from
  `input-schema-fallbacks.json#tools.buy_sensor` (`action`,`sensorId`,`fieldId`,`field_id`,
  `quantity`, plus common keys). `get_sensors` (info-economy.ts:412) takes no entity args.
- Registration/availability: `infoEconomyToolEntries` is spread into `orderedTools`
  (registry.ts:141); no availability predicate; phase `*`.
- Handler: info-economy.ts:279-406.
- Engine mutation: `createInstalledSensor` (info-sensors.ts:129-153) plus `toSensorState`
  (info-records.ts:28-51).
- Scheduler/Night: none for acquisition.
- Persisted state/invariants: `state.sensors` and `extendedSystems.infoNetwork.sensors`;
  `assertSensors` (invariants-sensing-marketing-water.ts:84-...).
- Observation/alert: `get_sensors` catalogue and residual map.
- Ledger/NAV: `payCash` debits `equipment`, credits `cash`; the residual is later scored
  (see stage 5).
- Exact symbols: `SENSOR_CATALOG`, `sensorDefinition`, `createInstalledSensor`,
  `toSensorState`, `infoEconomyToolEntries`.
- Evidence class: source-verified for all rows; runtime not re-probed.

## Notes

The catalog is the sole price authority for the purchase path, so a caller cannot forge the id
or the price. The alias mismatch (`sensor`/`sensor_id`) is a Low schema-drift issue recorded in
[findings-and-fixes.md](./findings-and-fixes.md#ym-04).
