# Stage 1 — Catalog identity and acquisition

Evidence class: `source-verified` (schema export also inspected read-only via `exportToolSchemas()`).

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Exposed | PASS | one `SENSOR_CATALOG` row, one `buy_sensor` entry, one `get_sensors` entry; no placeholder/shadow | source-verified |
| Reachable | PASS | domain `observe`, phase `*`, no `available`/`prerequisite`; catalog referenced by `get_observation` and `get_info_value` | source-verified |
| Executed | PASS | `buy_sensor` resolves the catalog row and debits the catalog price; no caller price key is read | source-verified |
| Effective | PASS | ledger debit `equipment`/cash, owner hours, both sensor seams written | source-verified |
| Observable | PASS | `get_sensors` returns catalogue + active/expired; `get_observation` repeats the catalogue | source-verified |
| Settled and durable | PASS | NAV residual equals catalog cost while inside lifetime; counted once | source-verified |
| Repeatable and economical | PASS (with caveat) | duplicate guard; `quantity > 1` refused; one active unit per sensor+scope | source-verified |

## Trace

- **Catalog row** — `src/farmbench/engine/info-sensors.ts#SENSOR_CATALOG`: `id: 'soil_moisture_probe'`, `name: 'Soil moisture probe'`, `kind: 'soil_probe'`, `costCents: 24000`, `installOwnerHours: 1.5`, `coverageAcres: 60`, `lifetimeDays: 1460`, `noiseMultiplier: 0.62`. Documented in `lat.md/information-programs.md#Sensors and subscriptions`.
- **Public tools and exact schema**
  - `buy_sensor` — `src/farmbench/tools/registry/info-economy.ts#infoEconomyToolEntries` (order 79), domain `observe`, phase `*`, description names the five catalog devices and says field devices require `field_id`. Exported `inputSchema` (additionalProperties false) exposes `sensorId` (string), `field_id` (string), `quantity` (number). Handler aliases: `sensorId|sensor|sensor_id`, `fieldId|field|field_id`.
  - `get_sensors` — same array (order 79.5), domain `observe`, phase `*`.
  - `get_observation` catalogue — `src/farmbench/engine/observe.ts` (line ~513) exposes `SENSOR_CATALOG` rows.
  - `get_info_value` pricing — `src/farmbench/tools/registry/info-value.ts` publishes `enablingTool: 'buy_sensor'` for each catalog row.
- **Availability predicate** — no `available` callback and no `prerequisite`; `availableToolsForState` (`src/farmbench/tools/registry.ts:1092`) admits it in every phase/state; `isAgentAdmitted` requires `placeholder !== true && agentSafe !== false` (passes).
- **Handler** — id lookup through `sensorDefinition()` (`src/farmbench/engine/info-sensors.ts`), which throws `RangeError` for an unknown id; the handler catches and returns `UNKNOWN_ID` with the available id list. Cost is always `sensor.costCents * quantity`; **no caller price is read**.
- **Validation** — `quantity` must be an integer 1..10; `quantity > 1` returns `DUPLICATE_SENSOR` (`one active unit per sensor and scope`). A field device with no `field_id` returns `VALIDATION_ERROR`; an unknown `field_id` returns `UNKNOWN_FIELD` before any money moves. `duplicateActiveSensor` (`src/farmbench/engine/info-sensors.ts#duplicateActiveSensor`) blocks a second active unit for the same sensor + scope (farm-wide sensors are scope `null`).
- **Capacity and affordability** — active count + quantity ≤ `MAX_SENSORS = 40` (expired units excluded); `INSUFFICIENT_FUNDS` carries `enablingTool: 'borrow_operating_line'`; `ownerHoursError` returns `NO_OPERATOR` past `MAX_OWNER_WORK_HOURS_PER_DAY`.
- **Engine mutation** — `payCash(state, costCents, 'Sensor purchase: soil_moisture_probe', 'equipment')`; `addOwnerHours(paid, 1.5)`; `withInfo(..., sensors: [...])`; `state.sensors` appended with `toSensorState` (`src/farmbench/tools/registry/info-records.ts:28`).
- **Persisted state** — `info.sensors` (`InstalledSensor`: id, sensorId, kind, fieldId, installedAt, expiresYearIndex/Day, noiseMultiplier, coverageAcres, costCents) and `state.sensors` (`SensorState`: accuracy = 1 − noiseMultiplier = 0.38, drift = 0, active = true, expiry mirror).
- **Ledger and NAV** — `sensorCapitalCents` (`src/farmbench/engine/scoring.ts:389`) adds the catalog `costCents` while within lifetime and zero once expired; `computeNav` reads it once (`scoring.ts:915-917`). Residual equals purchase price at t0, so no NAV is minted.
- **Invariants** — `assertSensors` (`src/farmbench/engine/state/invariants-sensing-marketing-water.ts:86`) bounds the array, requires unique id, non-empty `sensorId`, valid kind/date/accuracy/drift/`active`; it does **not** assert catalog membership or field existence (SENS-07).

## Verdict for this stage

Catalog identity and acquisition pass on every gate. Open low finding: SENS-07 (exported schema omits accepted aliases; invariant does not bind `sensorId`/`fieldId` to the catalog/fields).
