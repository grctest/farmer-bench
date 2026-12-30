# Stage 1 — Catalog identity and acquisition

Scope: the `farm_weather_station` row in `SENSOR_CATALOG` with its accuracy, price and coverage is exposed through `get_sensors` and `buy_sensor`, and a caller-forged id or price is rejected.

Evidence class: **source-verified** (2026-12-29; seed 1 declared, `realism_v1`, standard opening, 365-day horizon, `full` observability). Runtime not probed.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Exposed | PASS | One catalog row (`info-sensors.ts:72`); `buy_sensor` at order 79, `get_sensors` at 79.5, phase `'*'`, domain `observe`, neither placeholder nor `agentSafe:false`; exported schemas built in `TOOL_REGISTRY` | source-verified |
| Reachable | PASS | No `available`/`prerequisite` on either entry, so `availableToolsForState` admits both in every phase and state; price 65,000¢, install 4 owner-hours, no field required | source-verified |
| Executed | PASS | `buy_sensor` handler resolves `sensorDefinition(sensorId)` (`info-sensors.ts:126`), validates quantity 1–10, requires a field only for field-scoped devices, rejects unknown ids with `UNKNOWN_ID` plus the catalog list, and charges only the catalog price | source-verified |
| Effective | PASS | The handler records the catalog row's `noiseMultiplier` (0.5), `costCents` (65,000), `coverageAcres: null` and expiry on both the info record (`InstalledSensor`) and the sensing mirror (`SensorState`); no caller field alters them | source-verified |
| Observable and recoverable | PASS | `get_sensors` returns active/expired sensors plus `catalogue`; `get_info_network` returns the active sensor list; `get_info_value` publishes `pricing.sensors[].enablingTool = 'buy_sensor'`; `get_observation.info.sensorCoverage` lists the device | source-verified |
| Settled and durable | PASS | `payCash(..., 'Sensor purchase: <id>', 'equipment')` posts one `equipment` debit / `cash` credit pair; record appended to `info.sensors` and `state.sensors` (`tools/registry/info-economy.ts:386-409`) | source-verified |
| Repeatable and economical | PASS | A second active station is refused with `DUPLICATE_SENSOR` before any debit or owner-hour charge; `quantity > 1` is also refused atomically; a caller price is never read | source-verified |

## Trace

- **Registry exposure** — `infoEconomyToolEntries` (`src/farmbench/tools/registry/info-economy.ts:271`) is spread into `orderedTools` in `src/farmbench/tools/registry.ts:146`; `TOOL_REGISTRY` sorts by order and asserts unique names (`registry.ts:948`). `providerVisibleTools()` (`registry.ts:1006`) and `exportToolSchemas()` (`registry.ts:1208`) include both names because `isAgentAdmitted` (`registry.ts:1000`) rejects only placeholder/`agentSafe:false`.
- **Catalog identity** — `SENSOR_CATALOG` (`info-sensors.ts:34`) row at `info-sensors.ts:72-84`: `id: 'farm_weather_station'`, `kind: 'weather_station'`, `costCents: 650_00`, `installOwnerHours: 4`, `coverageAcres: null`, `lifetimeDays: 3_650`, `noiseMultiplier: 0.5`, and a description naming weather advice and moisture scouting. `sensorDefinition` (`info-sensors.ts:126`) is the only lookup authority.
- **Schema / validation** — `buy_sensor` has no hand-written schema; `TOOL_REGISTRY` builds a closed generated schema (`registry.ts:899`) from the recorded arg surface (`sensorId`, `sensor_id`, `fieldId`, `field_id`, `quantity`, plus shared keys) with `additionalProperties: false`, and `validateToolArgs` (`runner/tool-validation.ts:252`) compiles it. `REJECTED_PRICE_ARG_KEYS` (`input-schema-fallbacks.ts:941`) keeps price-like keys off the fallback surface. `normalizeToolArgKeys` (`registry-types.ts:354`) mirrors snake→camel aliases (`GENERATED_TOOL_ARG_ALIASES` built from the fallback table) before validation.
- **Forged id** — an unknown `sensorId` returns `UNKNOWN_ID` with `available: SENSOR_CATALOG.map(id)` before any charge (`info-economy.ts:289-299`).
- **Forged price** — the handler computes `costCents = sensor.costCents * quantity` (`info-economy.ts:367`) and `payCash` charges exactly that; no handler argument is read for price. Unknown price-like arguments fail the closed schema.
- **Reachability predicate** — `availableToolsForState` (`registry.ts:1092`) filters by phase, `available`, `prerequisite` and livestock-only gates; `buy_sensor`/`get_sensors` declare none of the latter, so both are always offered.
- **Read side** — `get_sensors` (`info-economy.ts:430-465`) returns `activeSensors(info.sensors, current)`, the `expired` remainder, the full `SENSOR_CATALOG`, and a residual map (see WST-08 for the misnamed map).

## Stage verdict

**Functional.** The catalog row is an exposed, single, reachable authority; acquisition charges the published price and owner hours and rejects unknown ids and caller prices without mutating state. The only defect on this stage is observability metadata in `get_sensors` (WST-08, Low).

