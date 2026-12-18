# Stage 1 — Catalog identity and acquisition

Verdict: **Partial** (canonical path fully live; one Low schema-alias gap). Evidence class: **source-verified**. Seed frame `rain-gauge-audit-2026` / `standard` / default opening / 365 days — recorded, not executed.

Claim: the `rain_gauge` row is exposed through one `buy_sensor` registry entry with catalog-owned id, price and field scope; a caller-forged id or price is rejected.

## Complete trace

| Link | Exact source | Current behavior | Evidence class |
|---|---|---|---|
| Public tool / action + schema | `src/farmbench/tools/registry/info-economy.ts#infoEconomyToolEntries` → `buy_sensor` (`:272-426`) | `action: 'buy_sensor'`, `domain: 'observe'`, `phase: '*'`; generated provider schema keys (from `src/farmbench/tools/input-schema-fallbacks.json` `buy_sensor`) include `sensorId`, `field_id`/`fieldId`, `quantity`, `action`. No price key is advertised. | source-verified |
| Registration | `src/farmbench/tools/registry.ts#orderedTools` (`:145` spreads `infoEconomyToolEntries` once); `#TOOL_REGISTRY` (`:844-905`); `#TOOL_BY_NAME` (`:908-917`) | Exactly one `buy_sensor` entry; duplicate names throw at module load. No placeholder/shadow registration. | source-verified |
| Provider visibility / schema export | `#isAgentAdmitted` (`:962-964`), `#providerVisibleTools` (`:968-970`), `#exportToolSchemas` (`:1157-1180`) | `buy_sensor` has no `placeholder`/`agentSafe:false`, so it is provider-visible and exported. | source-verified |
| Availability predicate | `#availableToolsForState` (`:1054-1088`), `toolsForPhase` (`:983+`) | Phase `'*'` → all five phases; `observe` domain has no `prerequisite` and is not in `LIVESTOCK_ONLY_TOOLS`; cash/quantity/hours gates are inside the handler. Reflection is dispatcher-narrowed to reads/clock/memory, so the mutation is effectively callable in M/A/E/N. | source-verified |
| Dispatcher validation / normalization / idempotency | `src/farmbench/runner/dispatcher.ts#invokeToolCore` (`:1345-1381`), `src/farmbench/runner/tool-validation.ts#validateToolArgs` (`:252-327`), `#unsupportedToolArgs` (`:134-160`), `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys` (`:354-...`) | Shape → normalize snake aliases → closed Ajv `validationInputSchema` → unsupported-arg classification → handler. Call-id + content hash give idempotency. | source-verified |
| Handler | `info-economy.ts#buy_sensor.invoke` (`:281-424`) | `sensorDefinition(sensorId)` throws on unknown id → `UNKNOWN_ID` with published id list; no caller price is read. `costCents = sensor.costCents * quantity`, always catalog-derived. | source-verified |
| Engine mutation | `info-sensors.ts#SENSOR_CATALOG` (`:34-95`, `rain_gauge` `:35-46`); `#sensorDefinition` (`:126-132`); `info-common.ts#payCash` (`:55-82`) | Debits `equipment`, credits `cash` once via `postLedgerEntry`; `cashCents` re-derived from the ledger. Owner hours via `addOwnerHours` (`:39-52`) write `extendedSystems.wellbeing.workedHoursToday`. | source-verified |
| Scheduler / Night caller | None for acquisition (synchronous purchase); Night drift path is stage 3. | No deferred work order is created. | source-verified |
| Persisted state / invariants | `info-economy.ts:399-409`; `src/farmbench/engine/state/invariants-sensing-marketing-water.ts#assertSensors` (`:85-109`) | Appends to `extendedSystems.infoNetwork.sensors` and mirrors into `state.sensors` via `toSensorState`. `assertSensors` validates the public `SensorState[]` (bounded, unique ids, allowed kinds). | source-verified |
| Observation / alert | `get_sensors` (`info-economy.ts:427-465`); `informationNetworkSnapshot` (`:144-182`); `info-value.ts:174-179` | `get_sensors` returns the catalog and `catalogAuthority`; `get_info_network` publishes `pricing.sensors` with `enablingTool: 'buy_sensor'`. | source-verified |
| Ledger / NAV settlement | `info-common.ts#payCash`; `src/farmbench/engine/scoring.ts#sensorCapitalCents` (`:361-381`) | One 18,000¢ cash debit; NAV adds 18,000¢ sensor capital while live, so purchase does not mint NAV. | source-verified |

## Evidence / gate matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Partial | One correct entry, phase/domain/visibility correct, canonical `sensorId`/`field_id`/`quantity` admitted; the handler's `sensor` and `sensor_id` aliases are absent from the closed dispatch schema (`input-schema-fallbacks.json` has no `sensor_id`; `VALIDATION_ARG_KEYS` in `registry.ts:638-653` does not include it) → F-05 (Low). |
| Reachable | Pass | `phase: '*'`, no prerequisite, field/cash/hours checked before mutation. |
| Executed | Pass | Dispatcher guard chain → real handler → catalog-priced `payCash` + `createInstalledSensor`. |
| Effective | Pass | Catalog id, 18,000¢ price, 80-acre field scope and 0.72 multiplier persisted. |
| Observable / recoverable | Pass | `UNKNOWN_ID`, `VALIDATION_ERROR`, `UNKNOWN_FIELD`, `DUPLICATE_SENSOR`, `LIMIT_REACHED`, `INSUFFICIENT_FUNDS` (names `borrow_operating_line`). |
| Settled / durable | Pass | Single ledger posting; no double cash movement. |
| Repeatable / economical | Technical pass; economics not established | Second active unit per scope refused (stage 2); no 365-day run (F-07). |
