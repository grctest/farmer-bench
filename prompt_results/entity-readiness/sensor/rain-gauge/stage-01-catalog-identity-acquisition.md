# Stage 1 — Catalog identity and acquisition

The `rain_gauge` catalog row is exposed through `get_sensors` and `buy_sensor`, and a caller can
neither forge its id nor its price. The only identity drift is between the engine catalog and the
separately bundled data catalog.

## Evidence matrix

| Item | Exact source symbol | Evidence |
|---|---|---|
| Catalog row | `SENSOR_CATALOG` `src/farmbench/engine/info-sensors.ts:34-95`; rain gauge at `36-46` (cost 18,000¢, 1 owner-hour, 80 acres, 1,825-day life, 0.72 multiplier) | source-verified |
| Lookup authority | `SENSOR_BY_ID` `info-sensors.ts:97-99`; `sensorDefinition` `108-114` throws `RangeError` for unknown ids | source-verified |
| Single registry entry | `infoEconomyToolEntries` `src/farmbench/tools/registry/info-economy.ts:270-448`; `TOOL_REGISTRY` uniqueness asserted by `TOOL_BY_NAME` construction throwing on duplicates (`registry.ts:851-858`) | source-verified |
| Provider visibility | `providerVisibleTools` = `nonPlaceholderTools` (`registry.ts:986-988`); neither entry sets `placeholder` | source-verified |
| Phase / domain | `domain: 'observe'`, `phase: '*'` (`info-economy.ts:275-277`, `415-417`) | source-verified |
| Availability | `availableToolsForState` (`registry.ts:955-979`) filters only on `available`/`prerequisite`/labour gates; neither tool declares them, so both are reachable in every state | source-verified |
| Caller id | `buy_sensor` reads `sensorId|sensor|sensor_id`, resolves through `sensorDefinition`, returns `UNKNOWN_ID` with the published id list on failure (`info-economy.ts:280-295`) | source-verified |
| Caller price | No price argument is read: `costCents = sensor.costCents * quantity` from the catalog (`info-economy.ts:351`); `payCash` debits exactly that (`377-382`) | source-verified |
| Schema boundary | generated fallback schema admits `sensorId`, `fieldId`, `field_id`, `quantity` (`src/farmbench/tools/input-schema-fallbacks.json` `tools.buy_sensor`); validation in `validateToolArgs` (`src/farmbench/runner/tool-validation.ts:286-357`) | source-verified |
| Listing | `get_sensors` returns active, expired, catalogue and `catalogAuthority: 'engine/info-sensors.ts#SENSOR_CATALOG'` (`info-economy.ts:414-448`) | source-verified |
| Second catalog | `loadSensorCatalog` `src/farmbench/catalog/sensors.ts:12-15` reads `catalog/data/sensors/sensors.json`, exported through `src/farmbench/public/catalog.ts:133` | source-verified |

## Trace

- Public action: `buy_sensor {sensorId:'rain_gauge', fieldId}` and `get_sensors {}`.
- Registration: one entry each at `info-economy.ts:271-410` and `411-449`; `get_sensors` is re-named
  as `list_sensors` in `info-value.ts:46-56` (a distinct name, not a duplicate registration).
- Dispatcher: `invokeTool` → `invokeToolCore` → `normalizeToolArgKeys` → `validateToolArgs`
  (`src/farmbench/runner/dispatcher.ts:924-947`, `1008`, `1284-1305`).
- Handler: `info-economy.ts:280-408`.
- Engine mutation: none at catalog lookup; state mutation happens in stage 2.
- Scheduler/Night: none.
- Persisted state/invariants: none at this stage.
- Observation: `get_sensors` catalogue is the full `SENSOR_CATALOG`.
- Ledger/NAV: `payCash(..., 'equipment')` debit and cash credit on success (stage 5).
- Evidence: source-verified.

## Findings

- **RG-06 (Medium):** the bundled public catalog `src/farmbench/catalog/data/sensors/sensors.json`
  has no `rain_gauge` row and prices overlapping devices differently from the authority
  `buy_sensor` debits: soil moisture probe 45,000¢ vs 24,000¢, weather station 180,000¢ vs 65,000¢,
  yield monitor 220,000¢ vs 42,000¢. Both are exported (`public/catalog.ts:133` re-exports
  `loadSensorCatalog`; `get_sensors` publishes `SENSOR_CATALOG`). An agent reading the public
  catalog sees a different hardware market than the one it can buy from.
- **RG-05 (Low):** the handler accepts `sensor`/`sensor_id` (and `field`/`field_id`) aliases
  (`info-economy.ts:282`, `304`) but `TOOL_ARG_ALIASES` has no sensor entry
  (`src/farmbench/tools/registry-types.ts`) and the generated schema only declares `sensorId` and
  `fieldId|field_id`, so `sensor_id` is rejected at the boundary as an unsupported argument.

## Verdict

**Fully functional for identity and acquisition**, with a Medium provenance divergence (RG-06) and a
Low alias drift (RG-05). Forged ids fail with `UNKNOWN_ID`; a forged price cannot be expressed.
