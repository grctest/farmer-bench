# Stage 1: Catalog identity and acquisition

Verdict: **Fully functional (Pass)**. All evidence below is **source-verified**; no runtime probe.

## Evidence matrix

| Gate | Evidence | Exact symbol / line | Class |
|---|---|---|---|
| Exposed | `SENSOR_CATALOG` has exactly one `soil_moisture_probe` row: `costCents: 240_00` (24,000c), `installOwnerHours: 1.5`, `coverageAcres: 60`, `lifetimeDays: 1_460`, `noiseMultiplier: 0.62`, `kind: 'soil_probe'`. `get_sensors` publishes the whole catalogue plus installed/expired units. | `src/farmbench/engine/info-sensors.ts#SENSOR_CATALOG` :34–95 (probe :48–58); `tools/registry/info-economy.ts#get_sensors` :427–465 | source-verified |
| Exactly one registry entry | `TOOL_REGISTRY` asserts unique names at construction; `buy_sensor` (order 79) and `get_sensors` (order 79.5) each appear once, domain `observe`, phase `'*'`. | `tools/registry.ts#TOOL_REGISTRY` :844–905, uniqueness guard :908–917; `infoEconomyToolEntries` :271–465 | source-verified |
| Provider-visible / exported schema | `providerVisibleTools()` admits non-placeholder, agent-safe entries; `exportToolSchemas()` exports one canonical schema per visible tool. Both `buy_sensor`/`get_sensors` are admitted (no `placeholder`/`agentSafe:false`). Generated closed schemas use the fallback key set (includes `sensorId`, `field_id`, `quantity`, `fieldId`). | `tools/registry.ts#providerVisibleTools` :968–970, `#exportToolSchemas` :1157–1218; `tools/input-schema-fallbacks.json` (`buy_sensor` keys) | source-verified |
| Reachable | `buy_sensor` is phase `'*'`, needs cash `≥ costCents*quantity` and owner hours `≤ MAX_OWNER_WORK_HOURS_PER_DAY`; field devices need a real field. | `info-economy.ts#buy_sensor` :281–424; `#ownerHoursError` :115–131 | source-verified |
| Price authority — no caller price | Price is `sensor.costCents` from `sensorDefinition(sensorId)`; the handler never reads a caller-supplied price/cost key; unknown ids return `UNKNOWN_ID` with the published list. | `info-economy.ts#buy_sensor` :283–296, :367; `info-sensors.ts#sensorDefinition` :126–132 | source-verified |
| Field existence before cash | When a field id is supplied, `state.fields.find` must succeed (`UNKNOWN_FIELD`) **before** `payCash`. | `info-economy.ts#buy_sensor` :316–327 (cash at :393) | source-verified |
| Duplicate / stacking guard | `duplicateActiveSensor(activeInstalled, sensor.id, fieldScope, current)` OR `quantity > 1` returns `DUPLICATE_SENSOR`; quantity outside 1–10 returns `VALIDATION_ERROR`. | `info-economy.ts#buy_sensor` :297–304, :336–358; `info-sensors.ts#duplicateActiveSensor` :189–200 | source-verified |
| Bounds | `MAX_SENSORS = 40` over active units; expired hardware excluded; insufficient cash names `borrow_operating_line`. | `info-economy.ts` :110, :359–378 | source-verified |
| Settlement at purchase | `payCash` debits cash / credits `equipment`; owner hours added; both the `info.sensors` (InstalledSensor) and `state.sensors` (SensorState) seams written once. | `info-economy.ts#buy_sensor` :393–423; `tools/registry/info-records.ts#toSensorState` :28–54 | source-verified |

## Complete trace

- **Public action & schema:** `buy_sensor` (domain `observe`, phase `'*'`, order 79). Canonical args `sensorId`, `fieldId`/`field_id`, `quantity`; `sensor`/`sensor_id` are legacy native aliases resolved by `stringArgAny`. `validateToolArgs` normalizes snake_case keys then validates against the closed schema; `invokeTool` dispatches through `TOOL_REGISTRY`. (`runner/tool-validation.ts#validateToolArgs` :252; `tools/registry-types.ts#normalizeToolArgKeys` :354; `runner/dispatcher.ts#invokeTool` :944.)
- **Availability predicate:** `availableToolsForState` filters by phase, `available`, `prerequisite`, livestock gating; `buy_sensor` has none of these restrictions, so it is reachable in every phase from the opening state. (`tools/registry.ts#availableToolsForState` :1054–1088.)
- **Handler:** `infoEconomyToolEntries` order-79 `invoke` — catalog lookup → quantity/field validation → duplicate/stacking guard → cap → cash/hours → `createInstalledSensor` → `payCash` + `withInfo`/`addOwnerHours`.
- **Engine mutation:** `createInstalledSensor` computes expiry `addInfoDays(installedAt, 1_460)` and copies id/sensorId/kind/field/expiry/noise/cost. (`info-sensors.ts#createInstalledSensor` :147–171.)
- **Scheduler / Night caller:** none at purchase (cash/hours are synchronous). Night drift begins only after install (Stage 3).
- **Persisted state & invariants:** `info.sensors[]` (InstalledSensor) and `state.sensors[]` (SensorState). NAV carries the residual once (Stage 5). `unique id` built from sensor id + year + day + high-water suffix.
- **Observation / alert:** `get_sensors` publishes active + expired + catalogue + `residualBySensorId` — catalog authority named as `engine/info-sensors.ts#SENSOR_CATALOG`.
- **Ledger / NAV settlement:** `payCash` posts `Sensor purchase: <id>` (cash credit / equipment debit); the purchase itself cannot mint NAV because `sensorResidualCents`/catalog cost equals purchase cost (Stage 5).
- **Rejection codes:** `UNKNOWN_ID`, `VALIDATION_ERROR`, `UNKNOWN_FIELD`, `DUPLICATE_SENSOR`, `LIMIT_REACHED`, `INSUFFICIENT_FUNDS`, `NO_OPERATOR` — all registered in `tools/tool-codes.ts` (`UNKNOWN_ID`→`NOT_FOUND` alias :64, `DUPLICATE_SENSOR` :218/:740, `UNKNOWN_FIELD` :428).

## Resolved since prior audit

- **Catalog identity & price authoritative, no caller-forged id/price** — confirmed live in current source (`sensorDefinition` + `sensor.costCents`).
- **Field existence validated before cash moves** — confirmed (`:316–327` precedes `:393`).
- **SMP-03 (quantity stacking)** — current source rejects `quantity > 1` outright (`:346`); a single call cannot stack identical probes. Historical caveat, now resolved.

## Open findings touching this stage

- **F-04 (Low)** — the engine-level `sensorAppliesToField` field-existence branch is dead because `buy_sensor` calls `createInstalledSensor` without `farm`; the tool's manual check is the sole guard. See findings-and-fixes.md.
