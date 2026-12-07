# Stage 1 — Catalog identity and acquisition

One catalog row, one id, one price. `get_sensors` and `buy_sensor` are provider-visible, phase `*`,
with no availability predicate, and the handler never reads a caller price.

## Evidence matrix

| Item | Exact source symbol | Evidence |
|---|---|---|
| Catalog row `farm_weather_station`, kind `weather_station`, 65,000¢, farm-wide (`coverageAcres: null`), 3,650 days, noise 0.5 | `src/farmbench/engine/info-sensors.ts#SENSOR_CATALOG` (`info-sensors.ts:71-82`) | source-verified |
| Closed id authority | `SENSOR_BY_ID` `97-99`; `sensorDefinition` `108-114` | source-verified |
| Read/purchase entries | `info-economy.ts#infoEconomyToolEntries` `269-447` | source-verified |
| Registration | `registry.ts:141`; `providerVisibleTools` `778-780`; `exportToolSchemas` `844` | source-verified |
| Availability | `phase: '*'`, no `available`/`prerequisite` (`info-economy.ts:276`, `415`); `availableToolsForState` `registry.ts:747-771` | source-verified |
| Forged id | `info-economy.ts:281-294` `UNKNOWN_ID` | source-verified |
| Price | `sensor.costCents * quantity` (`info-economy.ts:350`); no price arg | source-verified |
| Cash | `payCash(... 'equipment')` (`info-economy.ts:375-380`) | source-verified |

## Trace

- Public action: `buy_sensor { sensorId: 'farm_weather_station' }` (field id optional and, per stage 2,
  harmful); `get_sensors {}`.
- Handler: `infoEconomyToolEntries` order 79 / 79.5.
- Engine mutation: catalog lookup, cash debit, owner-hours debit (4 h), append to both sensor lists
  (`info-economy.ts:366-392`).
- Scheduler/Night: none for acquisition.
- Persisted/invariants: bounded to 40 sensors; `assertSensors` (`invariants-sensing-marketing-water.ts:84-112`).
- Observation: `get_sensors` lists active, expired, catalogue and residual.
- Ledger/NAV: equipment expense; residual in stage 5.
- Evidence: source-verified.

## Verdict

**Fully functional** for identity, exposure, reachability and forged-id/price rejection. Low alias
gap WST-15 (`sensor`/`sensor_id` accepted by handler, absent from closed schema).
