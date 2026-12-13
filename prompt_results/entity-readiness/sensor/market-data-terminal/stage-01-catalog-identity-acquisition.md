# Stage 1 — Catalog identity and acquisition

The `market_terminal` row is exposed through `get_sensors` and `buy_sensor`, and its id and price
are catalog-owned. The bundled data catalog omits it.

## Evidence matrix

| Item | Exact source symbol | Evidence |
|---|---|---|
| Catalog row | `SENSOR_CATALOG` `src/farmbench/engine/info-sensors.ts:83-94`: cost 12,000¢, 0.5 owner-hours, farm-wide (`coverageAcres: null`), 1,825-day life, 0.7 multiplier, kind `market_terminal` | source-verified |
| Lookup authority | `SENSOR_BY_ID`/`sensorDefinition` (`info-sensors.ts:97-114`) | source-verified |
| Single registry entry | `infoEconomyToolEntries` `src/farmbench/tools/registry/info-economy.ts:270-448`; duplicate names throw at `TOOL_BY_NAME` (`registry.ts:851-858`) | source-verified |
| Provider visibility | `providerVisibleTools` = `nonPlaceholderTools` (`registry.ts:986-988`); no placeholder flag | source-verified |
| Phase/domain/availability | `observe`, `'*'` (`info-economy.ts:275-277`, `415-417`); no `available`/`prerequisite`, so `availableToolsForState` (`registry.ts:955-979`) always admits | source-verified |
| Caller id | `UNKNOWN_ID` + published list on lookup failure (`info-economy.ts:282-295`) | source-verified |
| Caller price | none read; `costCents = sensor.costCents * quantity` (`info-economy.ts:351`) | source-verified |
| Schema | `tools.buy_sensor` in `input-schema-fallbacks.json` (`sensorId`, `fieldId`, `field_id`, `quantity`); `validateToolArgs` (`runner/tool-validation.ts:286-357`) | source-verified |
| Listing | `get_sensors` publishes the catalogue and its authority (`info-economy.ts:414-448`) | source-verified |
| Bundled catalog | `catalog/data/sensors/sensors.json` has only soil moisture probe, weather station and yield monitor - no `market_terminal` - via `loadSensorCatalog` (`catalog/sensors.ts:12-15`) | source-verified |

## Trace

- Public action: `buy_sensor {sensorId:'market_terminal'}`; `get_sensors {}`.
- Registration: `info-economy.ts:271-410`; `get_sensors` re-named `list_sensors` in
  `info-value.ts:46-56`.
- Dispatcher: `invokeTool` → `invokeToolCore` → `normalizeToolArgKeys` → `validateToolArgs`
  (`runner/dispatcher.ts:924-947`, `1008`, `1284-1305`).
- Handler: `info-economy.ts:280-408`.
- Engine mutation / Night / persisted state: none at lookup.
- Observation: full catalog in `get_sensors`.
- Ledger/NAV: on success only (stage 5).
- Evidence: source-verified.

## Findings

- **MT-04 (Medium):** the bundled public catalog (`catalog/data/sensors/sensors.json`, exported by
  `src/farmbench/public/catalog.ts:133`) omits the market terminal entirely and prices the other
  devices differently from `SENSOR_CATALOG` (shared root cause with rain-gauge RG-06). An agent
  reading the public catalog cannot discover this device.
- **MT-08 (Low):** the handler accepts `sensor`/`sensor_id` (`info-economy.ts:282`) but
  `TOOL_ARG_ALIASES` has no sensor entry and the schema declares only `sensorId`, so those aliases
  fail boundary validation.

## Verdict

**Fully functional for identity and acquisition**, with a Medium provenance divergence (MT-04) and
a Low alias drift (MT-08). Forged ids return `UNKNOWN_ID`; no price can be forged.
