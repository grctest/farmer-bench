# Stage 1 — Catalog identity and acquisition

## Scope

The `rain_gauge` row in `SENSOR_CATALOG` (accuracy, price, field scope) is
exposed through `get_sensors` and `buy_sensor`; caller-forged ids and prices are
rejected or ignored.

## Trace

### Exposed

| Item | Evidence |
|---|---|
| Catalog row | `src/farmbench/engine/info-sensors.ts#SENSOR_CATALOG`, entry `id: 'rain_gauge'`, `kind: 'field_sensor'`, `costCents: 180_00`, `installOwnerHours: 1`, `coverageAcres: 80`, `lifetimeDays: 1_825`, `noiseMultiplier: 0.72` |
| Lookup | `src/farmbench/engine/info-sensors.ts#sensorDefinition` (throws `RangeError` on unknown id) |
| Registry | `src/farmbench/tools/registry/info-economy.ts#infoEconomyToolEntries`: `buy_sensor` (order 79), `get_sensors` (order 79.5) |
| Phase / domain | both `domain: 'observe'`, `phase: '*'` (present in all four phases) |
| Visibility | `providerVisibleTools()` in `src/farmbench/tools/registry.ts` admits both (no `placeholder`, no `agentSafe: false`) |
| State gate | none — `availableToolsForState` only filters on `available`, `prerequisite` and the livestock-only list, so `buy_sensor`/`get_sensors` are reachable on the opening state |
| Schema | no hand-written `inputSchema`; argument surface comes from `fallbackArgKeysFor` / `TOOL_ARG_KEYS_BY_NAME` (`src/farmbench/tools/input-schema-fallbacks.ts`). Handler reads `sensorId|sensor|sensor_id`, `fieldId|field|field_id`, `quantity`. |
| Observation catalogue | `src/farmbench/engine/observe.ts` publishes the six-field catalogue (`observe.ts` `sensors: SENSOR_CATALOG.map(...)`) so a text-only agent can discover ids, price, hours, coverage, lifetime and multiplier without reading source |

`get_sensors` returns `sensors` (active `InstalledSensor`), `expired`,
`catalogue` (the full `SENSOR_CATALOG`), `catalogAuthority` and
`residualBySensorId`. The rain gauge row therefore carries its accuracy as
`noiseMultiplier` (0.72), its price as `costCents` (18,000) and its scope as
`coverageAcres` (80, `kind: 'field_sensor'`, non-null so field binding is
required).

### Reachable

- Cash: `buy_sensor` checks `state.finance.cashCents < costCents` and returns
  `INSUFFICIENT_FUNDS` with `enablingTool: 'borrow_operating_line'`.
- Operator hours: `ownerHoursError` in `info-economy.ts` against
  `MAX_OWNER_WORK_HOURS_PER_DAY`, returning `NO_OPERATOR`.
- Field prerequisite: a field device with no `fieldId` returns
  `VALIDATION_ERROR` (`<id> requires a field assignment`); an unknown field
  returns `UNKNOWN_FIELD`.
- No hidden state or caller-forged value is needed: price and hours come from
  the catalog row.

### Executed

`buy_sensor` handler (`info-economy.ts#infoEconomyToolEntries`, order 79):

1. `sensorDefinition(sensorId)`; unknown id → `UNKNOWN_ID` with `available`
   list (no cash, no hours).
2. `quantity` must be integer 1..10 (and `> 1` is refused, see below).
3. Field existence validated before any money moves.
4. Topic guard `duplicateActiveSensor(...)` and `quantity > 1` both return
   `DUPLICATE_SENSOR`.
5. Cash check, then `payCash(state, costCents, 'Sensor purchase: ...', 'equipment')`,
   then `addOwnerHours`, then `withInfo(..., { sensors: [...installed] })` and
   the `state.sensors` mirror via `toSensorState`.
6. Installed ids are `SEN-<sensorId>-<year>-<day>-<index>` — deterministic and
   unique because the array only grows.

Price authority: the handler never reads a caller price key; `costCents` is
`sensor.costCents * quantity`. Because `buy_sensor` declares no `inputSchema`,
`validateToolArgs` returns before the unsupported-argument gate
(`src/farmbench/runner/tool-validation.ts` early return when `schema ===
undefined`), so a caller-supplied price key is accepted and silently ignored
rather than echoed. It can never change the debit.

### Effective

Purchase changes persisted `state.extendedSystems.infoNetwork.sensors`
(`InstalledSensor`) and `state.sensors` (`SensorState` mirror via
`src/farmbench/tools/registry/info-records.ts#toSensorState`), debits cash and
posts the `equipment` ledger entry. Later reads (`get_sensors`,
`scout_field_visit`, `schedule_irrigation`, `get_observation`,
`get_nav_breakdown`) consume those persisted records, not caller labels.

### Observable and recoverable

- Unknown id: `UNKNOWN_ID` with the available id list, non-destructive.
- Missing / unknown field: `VALIDATION_ERROR` / `UNKNOWN_FIELD`, non-destructive.
- Duplicate: `DUPLICATE_SENSOR` with `sensorId`, `fieldId`, `quantity`, `reason`.
- Cap: `LIMIT_REACHED` with `limit: 40` and `active` count.
- Cash / operator blocks name an enabling tool.
- `get_observation` publishes `infoNetwork.sensorCoverage` (installed count,
  market/weather multipliers and up to 8 devices) and the catalogue.

### Settled and durable

Encoded in [stage-5](stage-5-settlement-and-recurrence.md).

### Repeatable

A second field can receive its own gauge; the duplicate guard is scoped by
`(sensorId, fieldId)`, so equivalent purchased scopes remain legal.

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| Catalog row exists with 0.72 / 18,000 / 80 acres / 1,825 days | source-verified | `engine/info-sensors.ts#SENSOR_CATALOG` |
| One canonical registration for `buy_sensor`, phase `*`, domain `observe` | source-verified | `tools/registry/info-economy.ts#infoEconomyToolEntries` |
| `get_sensors` is reachable on the opening state | source-verified | `tools/registry.ts#availableToolsForState` |
| Forged sensor id rejected with `UNKNOWN_ID` before any mutation | source-verified | `info-economy.ts` order 79 handler |
| Caller price is never read; catalog price debited | source-verified | `info-economy.ts` order 79 (`costCents = sensor.costCents * quantity`) |
| Observation catalog exposes the gauge for discovery | source-verified | `engine/observe.ts` (`sensors: SENSOR_CATALOG.map(...)`) |
| `get_sensors` advertises a per-focus multiplier it never returns (RG-05) | source-verified | `info-economy.ts` order 79.5 description vs handler return object |
| `list_sensors` shadow entry with a stale description (RG-06) | source-verified | `tools/registry/info-value.ts` order 96 spreads `get_sensors` |

## Status

**Partially functional** (source-verified). Core acquisition path is complete;
findings RG-05 and RG-06 are agent-facing discoverability defects. Not
runtime-probed.
