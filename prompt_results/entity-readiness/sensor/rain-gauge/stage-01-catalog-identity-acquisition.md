# Stage 1 — Catalog identity and acquisition

One catalog row, one id, one price. `get_sensors`/`buy_sensor` are provider-visible, phase `*`, no
availability predicate; a forged id returns `UNKNOWN_ID` and no caller price is read.

## Evidence matrix

| Item | Exact source symbol | Evidence |
|---|---|---|
| Catalog row `rain_gauge`, kind `field_sensor`, 18,000¢, 80 acres, 1,825 days, noise 0.72 | `src/farmbench/engine/info-sensors.ts#SENSOR_CATALOG` (`info-sensors.ts:35-46`) | source-verified |
| Closed id authority | `SENSOR_BY_ID` `97-99`; `sensorDefinition` `108-114` | source-verified |
| Read/purchase entries | `info-economy.ts#infoEconomyToolEntries` `269-447` | source-verified |
| Registration/visibility | `registry.ts:141`; `providerVisibleTools` `778-780`; `exportToolSchemas` `844` | source-verified |
| Availability | `phase: '*'`, no `available`/`prerequisite` (`info-economy.ts:276`, `415`); `availableToolsForState` `registry.ts:747-771` | source-verified |
| Forged id | `info-economy.ts:281-294` | source-verified |
| Price | `sensor.costCents * quantity` (`info-economy.ts:350`) | source-verified |
| Cash | `payCash(... 'equipment')` (`info-economy.ts:375-380`) | source-verified |

## Trace

- Public action: `buy_sensor { sensorId: 'rain_gauge', fieldId, quantity? }`; `get_sensors {}`.
- Handler: `infoEconomyToolEntries` order 79 / 79.5.
- Engine mutation: catalog lookup, field check, duplicate check, cash and 1 h owner time, append to
  both sensor lists (`info-economy.ts:326-392`).
- Scheduler/Night: none for acquisition.
- Persisted/invariants: bounded to 40 sensors; `assertSensors`.
- Observation: `get_sensors` lists active/expired/catalogue/residual.
- Ledger/NAV: equipment expense; residual stage 5.
- Evidence: source-verified.

## Verdict

**Fully functional** for identity, exposure, reachability and forged-id/price rejection. Low alias
gap RG-14.
