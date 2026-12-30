# Stage 1 — Catalog identity and acquisition

## Scope

The `market_terminal` row in `SENSOR_CATALOG` (price, accuracy/noise, farm-wide scope) is exposed through `get_sensors` and `buy_sensor`; a caller-forged id or price is rejected.

## Public surface and schema

| Item | Value | Source |
|---|---|---|
| Tool | `buy_sensor` (domain `observe`, action `buy_sensor`, phase `'*'`) | `src/farmbench/tools/registry/info-economy.ts:275` |
| Provider schema keys | `action`, `sensorId`, `fieldId`, `field_id`, `quantity` (no price key) | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` (generated `fallbackInputSchema`, `fallbackArgKeysFor`) |
| Handler argument reads | `sensorId`/`sensor`/`sensor_id`, `quantity`, `fieldId`/`field`/`field_id` | `src/farmbench/tools/registry/info-economy.ts:283,297,305` |
| Dispatch validation | domain-wide closed migration schema for `observe` + alias expansion | `src/farmbench/tools/registry.ts:261-280,894-923`, `src/farmbench/runner/tool-validation.ts#validateToolArgs` |
| Caller price | not a declared tool key; `priceCents`/`price` are in `CALLER_ATTESTATION_ARG_KEYS` and are never read by the handler; catalog cost is authoritative | `src/farmbench/tools/registry/info-economy.ts:367`, `src/farmbench/runner/tool-validation.ts:77-99` |
| Listing tool | `get_sensors` (domain `observe`, phase `'*'`), plus `get_info_network` and `get_observation.catalogue` | `src/farmbench/tools/registry/info-economy.ts:430`, `src/farmbench/tools/registry/observe.ts:1625,1634`, `src/farmbench/engine/observe.ts:513` |

## Catalog row

`src/farmbench/engine/info-sensors.ts#SENSOR_CATALOG` (`info-sensors.ts:34-95`) contains exactly one `market_terminal` row (`market_terminal` id at line 84):

- `kind: 'market_terminal'`
- `costCents: 120_00` (12,000c)
- `installOwnerHours: 0.5`
- `coverageAcres: null` → farm-wide (no field binding)
- `lifetimeDays: 1_825` (5 years)
- `noiseMultiplier: 0.7` → 30% noise reduction; the agent-visible "accuracy" equivalent is `1 - noiseMultiplier = 0.3` on the `SensorState` mirror (`src/farmbench/tools/registry/info-records.ts#toSensorState`)

## Availability and registration

- `TOOL_REGISTRY` contains exactly one `buy_sensor` and one `get_sensors` entry (`rg` over `src/` finds only `info-economy.ts:275,430`); neither carries `placeholder: true`, `available`, or `prerequisite`, so `availableToolsForState` (`src/farmbench/tools/registry.ts:1092-1139`) admits both in every phase.
- `get_sensors` is listed in the `observe` tool group; the provider can discover it before buying.

## Trace: buy → engine mutation → state

| Step | Detail | Source |
|---|---|---|
| Id resolution | `sensorDefinition(sensorId)` throws → `UNKNOWN_ID` with `available` = catalog ids | `info-economy.ts:284-296`; `info-sensors.ts:126-132` |
| Quantity guard | integer 1..10, else `VALIDATION_ERROR` | `info-economy.ts:297-304` |
| Field guard | field-scoped devices require `field_id` and an existing field (`UNKNOWN_FIELD`) | `info-economy.ts:305-325` |
| Farm-wide scope coercion | `coverageAcres === null || fieldId.length === 0 ? null : fieldId` | `info-economy.ts:332-335` |
| Duplicate guard | `duplicateActiveSensor(...) !== undefined || quantity > 1` → `DUPLICATE_SENSOR` (no cash/hours move; returns original state) | `info-economy.ts:336-358`; `info-sensors.ts:189-200` |
| Cap | active count + quantity > `MAX_SENSORS` (40) → `LIMIT_REACHED` | `info-economy.ts:110,360-366` |
| Cost | `sensor.costCents * quantity` from the catalog only | `info-economy.ts:367` |
| Cash gate | `state.finance.cashCents < costCents` → `INSUFFICIENT_FUNDS` naming `borrow_operating_line` | `info-economy.ts:368-378` |
| Owner hours | `installOwnerHours * quantity` vs `MAX_OWNER_WORK_HOURS_PER_DAY` (16) → `NO_OPERATOR` | `info-economy.ts:379-385`; `info-economy.ts:120-135` |
| Install | `createInstalledSensor` builds the record with `expiresYearIndex/Day`, `noiseMultiplier`, `costCents` | `info-economy.ts:386-390`; `info-sensors.ts:147-171` |
| Settlement | `payCash(state, costCents, 'Sensor purchase: market_terminal', 'equipment')` → ledger debit `equipment`, credit `cash`; `cashCents` recomputed from ledger | `info-economy.ts:392-397`; `src/farmbench/tools/registry/info-common.ts:55-82` |
| Persisted state | appended to `extendedSystems.infoNetwork.sensors` (rich record) and mirrored to `state.sensors` via `toSensorState` | `info-economy.ts:398-415`; `info-records.ts:28-55` |
| Response | `sensor`, `kind`, `quantity`, `costCents`, `ownerHours`, `noiseMultiplier`, `installed[]`, `catalogAuthority` | `info-economy.ts:403-425` |

## Exposed / reachable check

- Exposed: yes — one registry entry, phase `'*'`, observe domain, provider-visible, closed schema admits `sensorId`/`fieldId`/`quantity`.
- Reachable: yes — no prerequisite domain, no state gate; the only gates are cash (12,000c vs opening cash) and 0.5 owner-hours. No caller-forged values are consumed.
- Caller-forged id: rejected (`UNKNOWN_ID`) before any state change.
- Caller-forged price: ignored; the handler never reads a price key and the response is computed from `sensor.costCents`. Note `ignoredArgs` is only surfaced on validation failures by the dispatcher (`src/farmbench/runner/dispatcher.ts:1410`), so on a successful `buy_sensor` a caller-supplied `priceCents` is silently ignored rather than echoed.

## Evidence matrix

| Claim | Evidence class | Source symbol |
|---|---|---|
| `market_terminal` exists in the live catalog with 12,000c / 0.7 / `coverageAcres: null` / 1,825-day life | source-verified | `src/farmbench/engine/info-sensors.ts#SENSOR_CATALOG` |
| `buy_sensor` and `get_sensors` are singly registered and provider-visible | source-verified | `src/farmbench/tools/registry/info-economy.ts#infoEconomyToolEntries` |
| Unknown sensor id is rejected before mutation | source-verified | `info-economy.ts:284-296` |
| Purchase price is catalog-derived, never caller-supplied | source-verified | `info-economy.ts:367` |
| `get_sensors` publishes the catalog, active and expired installs, and residuals | source-verified | `info-economy.ts:430-458` |
| Prior dispatcher test bought `market_terminal` with seed `'1'` and saw NAV not increase | committed-artifact | `tests/unit/tools/information-economy.test.ts:63-87` |

## Findings touching this stage

- **F1 (Medium)** — bundled sensor catalog omits `market_terminal` and disagrees on prices; see [findings-and-fixes.md](findings-and-fixes.md).
- **F5 (Low)** — success response echoes caller `fieldId` for a farm-wide device while the installed record has `null`.

## Outcome

Catalog identity and acquisition are functional in source. The live acquisition path is source-verified end-to-end; the documented catalog authority (`sensors.json`) disagrees with the live table (F1).

