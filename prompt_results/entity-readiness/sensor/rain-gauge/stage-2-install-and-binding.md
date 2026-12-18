# Stage 2 — Install and binding

Verdict: **Pass**. Evidence class: **source-verified**. Frame `rain-gauge-audit-2026` / `standard` / default opening / 365 days — recorded, not executed.

Claim: `createInstalledSensor` binds one gauge to one real field with a unique id; duplicate and unbound installs fail non-destructively.

## Complete trace

| Link | Exact source | Current behavior | Evidence class |
|---|---|---|---|
| Public tool / action | `info-economy.ts#buy_sensor` (`:272-426`) | Same single entry as stage 1; `fieldId`/`field`/`field_id` accepted by `stringArgAny`. | source-verified |
| Registration / availability | `registry.ts#TOOL_REGISTRY` (`:844`), `#availableToolsForState` (`:1054`) | One entry, phase `'*'`, observe domain, provider-visible. | source-verified |
| Dispatcher validation | `dispatcher.ts#invokeToolCore` (`:1345-1381`) | Argument shape/alias/schema guards run before the handler. | source-verified |
| Handler field gates | `info-economy.ts:305-327` | Field-scoped device (`coverageAcres !== null`, true for `rain_gauge`) with no field id → `VALIDATION_ERROR`; a named field not in `state.fields` → `UNKNOWN_FIELD`. Both occur **before** `payCash` (`:393`). | source-verified |
| Duplicate / quantity guard | `info-economy.ts:328-358` | `activeInstalled = activeSensors(info.sensors, current)`; `duplicateActiveSensor(activeInstalled, sensor.id, fieldScope, current) !== undefined \|\| quantity > 1` → `DUPLICATE_SENSOR`. `fieldScope` is forced to `null` for farm-wide devices or when no field was passed. | source-verified |
| Cap guard | `info-economy.ts:359-366` | `activeInstalled.length + quantity > MAX_SENSORS (40)` → `LIMIT_REACHED`; expired records excluded. | source-verified |
| Engine mutation | `info-sensors.ts#createInstalledSensor` (`:147-171`), `#sensorAppliesToField` (`:135-144`), `#sensorCatalogExpiry` (`:115-123`) | Validates field membership against `farm.fields`, derives inclusive expiry from 1,825-day catalog lifetime, copies catalog `noiseMultiplier`/`coverageAcres`/`costCents`. | source-verified |
| Unique id | `info-economy.ts:384-392` | `SEN-${sensor.id}-${year}-${day}-${(info.sensors?.length ?? 0) + index + 1}`; `info.sensors` is only appended (no pruning found in `src/farmbench`), so the suffix is monotonically increasing. | source-verified |
| Scheduler / Night caller | None at install; expiry is derived on read (`activeSensors`, `infoNotExpired`). | No work order. | source-verified |
| Persisted state / invariants | `info-economy.ts:399-409`; `invariants-sensing-marketing-water.ts#assertSensors` (`:85-109`) | `infoNetwork.sensors` (installed records) + `state.sensors` (public mirror). Public mirror validated; installed-record array is **not** validated by `assertInfoNetworkExtendedState` (`:583-617`) → F-06 (Low). | source-verified |
| Observation / alert | `get_sensors` (`:427-465`) returns `sensors`, `expired`, `catalogue`, `residualBySensorId`. | Duplicate/unbound attempts are non-destructive: each rejection returns the original `state` unchanged. | source-verified |
| Ledger / NAV | No cash moves on any rejection path; success posts once (stage 1/5). | Non-destructive failure confirmed by returned `state` identity in each branch. | source-verified |

## Evidence / gate matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Partial | Same `sensor`/`sensor_id` alias gap as stage 1 (F-05); the canonical `field_id` alias is admitted. |
| Reachable | Pass | Field and cash prerequisites are explicit and disclosed. |
| Executed | Pass | `createInstalledSensor` really validates membership and catalog expiry. |
| Effective | Pass | One field-bound record with catalog-derived 80-acre scope and 0.72 band. |
| Observable / recoverable | Pass | `UNKNOWN_FIELD`, `VALIDATION_ERROR`, `DUPLICATE_SENSOR`, `LIMIT_REACHED`; state untouched on refusal. |
| Settled / durable | Pass | One cash posting only on success; install id unique. |
| Repeatable / economical | Technical pass; economics not established | Repeat install on same field/scope refused; guard paths fail safely. |
