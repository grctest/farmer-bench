# Stage 1 — Catalog identity and acquisition

The `yield_monitor` row is exposed through `get_sensors` and `buy_sensor`, and both its id and price
are catalog-owned. The identity drift is between the engine catalog and the bundled data catalog.

## Evidence matrix

| Item | Exact source symbol | Evidence |
|---|---|---|
| Catalog row | `SENSOR_CATALOG` `src/farmbench/engine/info-sensors.ts:59-70`: cost 42,000¢, 2 owner-hours, 120 acres, 3,650-day life, 0.6 multiplier, kind `field_sensor` | source-verified |
| Lookup authority | `SENSOR_BY_ID` `info-sensors.ts:97-99`; `sensorDefinition` `108-114` | source-verified |
| Single registry entry | `infoEconomyToolEntries` `src/farmbench/tools/registry/info-economy.ts:270-448`; `TOOL_BY_NAME` throws on duplicate names (`registry.ts:851-858`) | source-verified |
| Provider visibility | `providerVisibleTools` = `nonPlaceholderTools` (`registry.ts:986-988`); no `placeholder` flag on either tool | source-verified |
| Phase/domain/availability | `domain: 'observe'`, `phase: '*'` (`info-economy.ts:275-277`, `415-417`); no `available`/`prerequisite` predicate, so `availableToolsForState` (`registry.ts:955-979`) always admits them | source-verified |
| Caller id | `sensorDefinition(sensorId)` with `UNKNOWN_ID` + published list on failure (`info-economy.ts:282-295`) | source-verified |
| Caller price | `costCents = sensor.costCents * quantity` (`info-economy.ts:351`); no price argument is read | source-verified |
| Schema | `tools.buy_sensor` in `src/farmbench/tools/input-schema-fallbacks.json` admits `sensorId`, `fieldId`, `field_id`, `quantity`; checked by `validateToolArgs` (`src/farmbench/runner/tool-validation.ts:286-357`) | source-verified |
| Listing | `get_sensors` (`info-economy.ts:414-448`) publishes catalogue + `catalogAuthority` | source-verified |
| Second catalog | `catalog/data/sensors/sensors.json` via `loadSensorCatalog` (`src/farmbench/catalog/sensors.ts:12-15`), exported by `src/farmbench/public/catalog.ts:133` | source-verified |

## Trace

- Public action: `buy_sensor {sensorId:'yield_monitor', fieldId}`; `get_sensors {}`.
- Registration: `info-economy.ts:271-410`; `get_sensors` re-named `list_sensors` in
  `info-value.ts:46-56` (distinct name).
- Dispatcher: `invokeTool` → `invokeToolCore` → `normalizeToolArgKeys` → `validateToolArgs`
  (`src/farmbench/runner/dispatcher.ts:924-947`, `1008`, `1284-1305`).
- Handler: `info-economy.ts:280-408`.
- Engine mutation / Night / persisted state: none at lookup.
- Observation: full `SENSOR_CATALOG` in `get_sensors`.
- Ledger/NAV: on success only (stage 5).
- Evidence: source-verified.

## Findings

- **YM-05 (Medium):** the bundled public catalog (`catalog/data/sensors/sensors.json`) prices the
  yield monitor at 220,000¢ with `coverage_acres: 0` (farm-wide) while the engine authority prices
  it 42,000¢ with 120 covered acres and requires a field. Both surfaces are public
  (`public/catalog.ts:133`; `get_sensors` `catalogAuthority`). An agent reading the data catalog
  sees a different device at five times the price.
- **YM-06 (Low):** `buy_sensor` accepts `sensor`/`sensor_id` (`info-economy.ts:282`) but
  `TOOL_ARG_ALIASES` has no sensor entry (`registry-types.ts`) and the schema declares only
  `sensorId`, so those aliases fail boundary validation.

## Verdict

**Fully functional for identity and acquisition**, with a Medium provenance divergence (YM-05) and
a Low alias drift (YM-06). Forged ids return `UNKNOWN_ID`; there is no price argument to forge.
