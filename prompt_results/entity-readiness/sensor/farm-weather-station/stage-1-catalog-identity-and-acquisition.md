# Stage 1 — Catalog identity and acquisition

Question: is the `farm_weather_station` row in `SENSOR_CATALOG` with its accuracy, price and focuses exposed through `get_sensors` and `buy_sensor`, and is a caller-forged id or price rejected?

**Stage verdict: Pass (fully functional).** All applicable gates pass in source.

## Complete trace

| Trace item | Current-source detail | Class |
|---|---|---|
| Public tool / action, exact schema | `buy_sensor` (`infoEconomyToolEntries`, order 79, domain `observe`, phase `'*'`); generated closed schema admits canonical `sensorId`, `quantity`, `field_id` (snake wins over `fieldId` via `canonicalArgKeys`) plus common keys; handler additionally reads `sensor`/`sensor_id` aliases and dispatch mirrors snake_case via `TOOL_ARG_ALIASES#normalizeToolArgKeys`. `get_sensors` (order 79.5, domain `observe`, phase `'*'`, read-only). | source-verified |
| Registration predicate | `infoEconomyToolEntries` spread into `TOOL_REGISTRY` (`tools/registry.ts:145`); exported via `providerVisibleTools()`/exportToolSchemas (`:968`, `:1157`); no `placeholder`, `available`, or `prerequisite` gate — reachable from opening state. | source-verified |
| Availability predicate | `availableToolsForState` (`:1054-1088`) admits both in `M/A/E/N/R` (phase `'*'`); not in `LIVESTOCK_ONLY_TOOLS`. | source-verified |
| Handler | `buy_sensor` invoke `info-economy.ts:281-424`; `get_sensors` invoke `:436-463`. | source-verified |
| Id trust boundary | `sensorId = stringArgAny(input,'sensorId','sensor','sensor_id')` (`:283`); `sensorDefinition(sensorId)` (`info-sensors.ts:126-132`) throws `RangeError` on unknown id → handler returns `UNKNOWN_ID` with the published `available` list (`info-economy.ts:285-296`). A forged id cannot enter state. | source-verified |
| Price trust boundary | `costCents = sensor.costCents * quantity` (`:367`) from the catalog row; no caller price key is read. `get_sensors` republishes `catalogue: SENSOR_CATALOG` (`:447`) and `residualBySensorId` derived from `sensorDefinition(...).costCents` (`:449-460`). | source-verified |
| Quantity / duplicate boundary | `quantity` integer 1..10 (`:297-304`); `quantity > 1` rejected `DUPLICATE_SENSOR` (`:340-357`) because one active unit per sensor+scope is the rule. | source-verified |
| Engine mutation | `payCash` (`info-common.ts:55-82`) posts one balanced `equipment`/`cash` ledger pair and updates `finance.cashCents`; `createInstalledSensor` appends the record to `info.sensors`; `toSensorState` mirrors it to `state.sensors` (`info-economy.ts:399-410`). | source-verified |
| Scheduler / Night caller | None at purchase; synchronous tool mutation committed by dispatcher. | source-verified |
| Persisted state & invariants | `installed` is an `InstalledSensor` (`info-sensors.ts:147-171`) with catalog-derived expiry and cost; the mirror `SensorState` passes `assertSensors` (`invariants-sensing-marketing-water.ts:85-113`) — unique id, `weather_station` in `SENSOR_KINDS`, unit-interval accuracy 0.5/drift 0, `active: true`. | source-verified |
| Observation / alert | `get_sensors` returns active + expired + full catalog + residual; `get_info_value` publishes every catalog row with `enablingTool: 'buy_sensor'` (`info-value.ts:174-179`), so an agent without a station sees the next enabling tool. | source-verified |
| Ledger / NAV settlement | One `equipment` debit / `cash` credit at purchase; NAV later counts the station once (`scoring.ts:361-381`, `:817`). | source-verified |

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | One registry entry per verb (`buy_sensor`, `get_sensors`), correct phase/domain, provider-visible, generated closed schema admits the canonical id key and aliases. |
| Reachable | Pass | No domain/state prerequisite; cash and owner-hours checked with explicit `INSUFFICIENT_FUNDS`/`NO_OPERATOR` codes. |
| Executed | Pass | Handler routes to real `sensorDefinition`/`createInstalledSensor`/`payCash`; dispatcher commits replacement state; rejection paths return original state. |
| Effective | Pass | The catalog row becomes an active installed sensor on both seams; the catalog price is the only price authority. |
| Observable/recoverable | Pass | `get_sensors` and `get_info_value` disclose catalog, cost, expiry and enabling tool; `UNKNOWN_ID` returns the available list. |
| Settled/durable | Pass | Single balanced ledger posting; state passes structural invariants; NAV prices once. |
| Repeatable/economical | Technical Pass / economic not verified | A second distinct purchase is governed by the duplicate guard and `MAX_SENSORS = 40`; no 365-day run re-probed. |

## Exact source symbols

`src/farmbench/engine/info-sensors.ts#SENSOR_CATALOG`, `#sensorDefinition`, `#publishedSensorNoiseMultiplier`, `#createInstalledSensor`, `#sensorResidualCents`; `src/farmbench/tools/registry/info-economy.ts#infoEconomyToolEntries` (`buy_sensor`, `get_sensors`); `src/farmbench/tools/registry/info-records.ts#toSensorState`; `src/farmbench/tools/registry/info-common.ts#payCash`; `src/farmbench/tools/registry/info-value.ts` sensor pricing; `src/farmbench/tools/registry.ts#availableToolsForState`, `#providerVisibleTools`, `#exportToolSchemas`; `src/farmbench/engine/state/invariants-sensing-marketing-water.ts#assertSensors`.
