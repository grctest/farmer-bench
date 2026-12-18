# Stage 1 — Catalog identity and acquisition

**Verdict: Fully functional.** The `yield_monitor` row is a single, provider-visible catalog entry; `buy_sensor` resolves the id against the engine catalog and derives price from it, so a forged id or price cannot be settled.

## Complete trace

| Aspect | Current reality (source-verified) |
|---|---|
| Public tool / action / schema | `buy_sensor` (`domain: 'observe'`, `action: 'buy_sensor'`, `phase: '*'`) at `src/farmbench/tools/registry/info-economy.ts:275-425`. Generated schema (`inputSchemaGenerated`): accepts `sensorId \| sensor \| sensor_id`, `fieldId \| field \| field_id`, `quantity` (integer 1–10); snake→camel mirror via `normalizeToolArgKeys` (`tools/registry-types.ts#normalizeToolArgKeys` :354-402); aliases read by `stringArgAny` (`registry-types.ts:220-231`). `get_sensors` (read-only) at `info-economy.ts:430-465`. |
| Registration / availability predicate | Single entry via `infoEconomyToolEntries` (`info-economy.ts:271`), merged into `orderedTools` at `tools/registry.ts:145`, uniqueness asserted at `tools/registry.ts#TOOL_BY_NAME` :907-917. No `placeholder`/`agentSafe:false`; `isAgentAdmitted` (`registry.ts:962-964`) and `providerVisibleTools` (:968-970) expose it; `exportToolSchemas` (:1157+) exports it. `availableToolsForState` (:1054-1088) applies no domain/certification gate to it; `observe` is not a `DRY_RUN_DOMAINS` member (`registry.ts:235-247`), so no preview shadow. |
| Handler | `buy_sensor.invoke` :281-424: `sensorDefinition(sensorId)` :284-296 throws `RangeError` on unknown id → structured `UNKNOWN_ID` with the full allowed id list; price/owner-hours/scope are read from the returned definition, never from args. |
| Engine mutation | `payCash(state, costCents, …, 'equipment')` :393-398 posts one debit/credit pair; `addOwnerHours` + `withInfo` :399-402 append the installed record; mirror into `state.sensors` :404-410 via `toSensorState` (`tools/registry/info-records.ts:28-39`). `payCash` (`tools/registry/info-common.ts:55-82`) recomputes cash from the ledger. |
| Scheduler / Night caller | None required for acquisition — mutation is synchronous in the dispatcher (`runner/dispatcher.ts#invokeTool` :944-966, idempotency cache :950-951). No work order is involved. |
| Persisted state / invariants | `extendedSystems.infoNetwork.sensors` (`engine/info-state.ts#InstalledSensor` :24-39) and top-level `state.sensors`. Unique id `SEN-${sensorId}-${year}-${day}-${n}` :387. No caller-supplied id/price is persisted. |
| Observation / alert | `get_sensors` :430-465 publishes `catalogue: SENSOR_CATALOG`, `catalogAuthority: 'engine/info-sensors.ts#SENSOR_CATALOG'`, active/expired lists and `residualBySensorId`. No hidden truth in the output. |
| Ledger / NAV settlement | One 42,000c cash debit with equipment credit (`info-common.ts#payCash`); NAV residual handled in Stage 5 (`engine/scoring.ts#sensorCapitalCents` :361-381). |
| Exact source symbols | `info-sensors.ts#SENSOR_CATALOG` :34-95 (yield_monitor row :60-70: costCents `420_00`, installOwnerHours `2`, coverageAcres `120`, lifetimeDays `3_650`, noiseMultiplier `0.6`, kind `field_sensor`), `#sensorDefinition` :126-132, `#publishedSensorNoiseMultiplier` :101-105; `info-economy.ts#buy_sensor` :275-425, `#get_sensors` :430-465; `tools/registry.ts#TOOL_REGISTRY` :844-905. |
| Evidence class | source-verified. |

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | One `buy_sensor` + one `get_sensors` entry, correct `observe`/`*`, provider-visible, uniqueness asserted at `registry.ts:911-914`. |
| Reachable | Pass | `availableToolsForState` has no extra prerequisite; failure codes give enabling tools (`INSUFFICIENT_FUNDS` → `borrow_operating_line`, `HOURS_*` from `ownerHoursError`). |
| Executed | Pass | Handler resolves id via `sensorDefinition`; price `sensor.costCents * quantity`; duplicates and cap checked before mutation. |
| Effective | Pass | Cash, ledger, owner hours and installed record mutate synchronously; `get_sensors` reads the same catalog. |
| Observable/recoverable | Pass | `UNKNOWN_ID`, `VALIDATION_ERROR`, `UNKNOWN_FIELD`, `DUPLICATE_SENSOR`, `LIMIT_REACHED`, `INSUFFICIENT_FUNDS`, hours errors are specific and state-preserving. |
| Settled/durable | Pass | Single ledger pair; persisted in two mirrors; no second settlement at purchase. |
| Repeatable/economical | Pass (static) | Guard paths fail non-destructively; multi-unit and duplicate orders refused. Runtime repeatability not re-probed. |

## Price/id forgery check (source-verified)

- Forged id: `sensorDefinition` throws → `UNKNOWN_ID` with allowed ids (`:284-296`).
- Forged price: no handler path reads a caller price. `priceCents` is a caller-attestation key echoed-and-ignored or schema-rejected (`runner/tool-validation.ts#CALLER_ATTESTATION_ARG_KEYS` :77-95, `#unsupportedToolArgs` :134-160); `costCents` is likewise not honoured. Price is always `sensor.costCents * quantity` (`:367`). No value mint.
