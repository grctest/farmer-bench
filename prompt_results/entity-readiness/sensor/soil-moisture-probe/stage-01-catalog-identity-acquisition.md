# Stage 1 — Catalog identity and acquisition

Catalog identity is authoritative: one row, one id, one price, and the purchase handler reads the
catalog rather than caller economics. Caller-forged ids are rejected.

## Evidence matrix

| Item | Exact source symbol | Evidence |
|---|---|---|
| Catalog row `soil_moisture_probe`, kind `soil_probe`, 24,000¢, 60 acres, 1,460-day life, 0.62 noise | `src/farmbench/engine/info-sensors.ts#SENSOR_CATALOG` (`info-sensors.ts:47-58`) | source-verified |
| Id→definition authority (closed map) | `SENSOR_BY_ID` at `info-sensors.ts:97-99`; `sensorDefinition` `info-sensors.ts:108-114` | source-verified |
| Read surface `get_sensors` | `src/farmbench/tools/registry/info-economy.ts#infoEconomyToolEntries` (`info-economy.ts:409-447`) | source-verified |
| Purchase surface `buy_sensor` | `info-economy.ts:269-408` | source-verified |
| Registration / visibility | `TOOL_REGISTRY` via `registry.ts:141`; `providerVisibleTools` `registry.ts:778-780` | source-verified |
| Phase/availability predicate | `phase: '*'`, no `available`/`prerequisite` (`info-economy.ts:276`, `info-economy.ts:415`); `availableToolsForState` `registry.ts:747-771` | source-verified |
| Forged id rejection | `info-economy.ts:281-294` returns `UNKNOWN_ID` with `available` list | source-verified |
| Price authority | `costCents = sensor.costCents * quantity` (`info-economy.ts:350`); no price arg is read | source-verified |
| Cash posting | `payCash(... 'equipment')` (`info-economy.ts:375-380`) | source-verified |
| Input schema | generated closed fallback `input-schema-fallbacks.json` `"buy_sensor"` keys (admits `sensorId`, `fieldId`, `field_id`, `quantity`); `validateToolArgs` `runner/tool-validation.ts:106-157` | source-verified |

## Trace

- Public action: `buy_sensor { sensorId, fieldId? , quantity? }`; `get_sensors {}`.
- Handler: `infoEconomyToolEntries` order 79 / 79.5.
- Engine mutation: catalog lookup, field-existence check (`info-economy.ts:314-325`), duplicate check
  (`info-economy.ts:329-342`), cash debit, owner-hours debit, append to `info.sensors` and
  `state.sensors` (`info-economy.ts:381-392`).
- Scheduler/Night: none needed for acquisition.
- Persisted state/invariants: `sensors` bounded to `MAX_SENSORS = 40` (`info-economy.ts:111`);
  structural checks in `invariants-sensing-marketing-water.ts:84-112`.
- Observation/alert: `get_sensors` lists active, expired, catalogue and residual by sensor id.
- Ledger/NAV: `payCash` posts the equipment expense; NAV residual is handled by scoring (stage 5).
- Evidence class: source-verified.

## Verdict

**Fully functional** for exposure, reachability and forged-id/price rejection. One Low schema-alias
gap is recorded (SMP-06): the handler accepts `sensor` (`info-economy.ts:281`) but the generated
closed schema only lists `sensorId`; `sensor_id` is mirrored to `sensorId` by
`normalizeToolArgKeys` before validation (`runner/tool-validation.ts:110`).
