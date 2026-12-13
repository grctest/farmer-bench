# Stage 2 — Install and binding

`createInstalledSensor` binds one gauge to one real field with a unique id, and unbound or duplicate
installs fail non-destructively. The duplicate guard is bypassable by `quantity > 1`.

## Evidence matrix

| Item | Exact source symbol | Evidence |
|---|---|---|
| Field requirement | `sensorAppliesToField` `info-sensors.ts:117-126` rejects a non-null `coverageAcres` device with `fieldId === null` | source-verified |
| Handler pre-check | `buy_sensor` returns `VALIDATION_ERROR {field:'field_id'}` for a field device without a field (`info-economy.ts:305-314`) | source-verified |
| Real field | `state.fields.find(...)`; missing field returns `UNKNOWN_FIELD` before any cash moves (`info-economy.ts:315-326`) | source-verified |
| Bound record | `createInstalledSensor` `info-sensors.ts:129-153`; copies sensorId, kind, fieldId, expiry (`addInfoDays(installedAt, lifetimeDays)`), noise multiplier, coverage, cost | source-verified |
| Unique id | `SEN-${sensor.id}-${yearIndex}-${day}-${info.sensors.length + index + 1}` (`info-economy.ts:369-376`); `info.sensors` is append-only so the counter is monotonic | source-verified |
| Duplicate guard | `duplicateActiveSensor` `info-sensors.ts:171-182`, called at `info-economy.ts:330-343` → `DUPLICATE_SENSOR` with unchanged state | source-verified |
| Capacity | `MAX_SENSORS = 40` (`info-economy.ts:111`), checked as `(info.sensors ?? []).length + quantity > MAX_SENSORS` (`344-350`) | source-verified |
| Cash/owner hours | `INSUFFICIENT_FUNDS` (`352-362`) and `NO_OPERATOR` (`363-367`, `ownerHoursError` `116-131`) before mutation | source-verified |
| Mirror | records are written to both `extendedSystems.infoNetwork.sensors` and `state.sensors` via `toSensorState` (`info-economy.ts:383-394`, `info-records.ts:28-51`) | source-verified |
| Invariant | `assertSensors` validates `state.sensors` ids/kinds/dates (`src/farmbench/engine/state/invariants-sensing-marketing-water.ts:92-126`); `assertInfoNetworkExtendedState` does not validate `info.sensors` (`579-620`) | source-verified |

## Trace

- Public action: `buy_sensor {sensorId:'rain_gauge', fieldId, quantity}`.
- Handler: `info-economy.ts:280-408`.
- Engine mutation: appends `InstalledSensor[]` to `info.sensors` and `SensorState[]` to
  `state.sensors`; owner hours via `addOwnerHours` (`info-common.ts:39-51`).
- Scheduler/Night: no aging or disposal job touches installed sensors.
- Persisted state: both arrays; no pruning of expired entries.
- Observation: `get_sensors` lists active and expired records (`info-economy.ts:427-430`).
- Ledger/NAV: cash debit (stage 5).
- Evidence: source-verified.

## Findings

- **RG-04 (Medium):** the duplicate check runs once before the loop that builds `quantity`
  records (`info-economy.ts:330-343` vs `369-376`), so `quantity: 2` installs two active gauges on
  the same field in one call. `sensorNoiseMultiplier` dedupes by `${sensorId}:${fieldId}` so the
  second unit adds no precision, but it does consume cash, owner hours and a NAV slot.
- **RG-03 (Medium):** `MAX_SENSORS` is a lifetime cap over an append-only array that never prunes
  expired records, and there is no sell/dispose tool for sensors (`sellAutomationAsset` covers only
  automation assets, `src/farmbench/engine/automation-assets.ts`). After 40 lifetime purchases every
  further `buy_sensor` returns `LIMIT_REACHED` even if all 40 have expired.
- **RG-09 (Low):** the `info.sensors` authority is not covered by any invariant:
  `assertInfoNetworkExtendedState` validates subscriptions and advice reads only
  (`invariants-sensing-marketing-water.ts:577-620`), so a corrupted or oversized `info.sensors`
  array (cap 40 enforced only in the handler) passes validation while `sensorNoiseMultiplier`,
  `get_sensors` and `get_value_of_information` consume it.
- **RG-08 (Low):** `addOwnerHours` returns the state unchanged when `extendedSystems.wellbeing` is
  absent (`info-common.ts:39-51`) while `buy_sensor` still reports `ownerHours: installHours` in its
  result (`info-economy.ts:402`); in a save without a wellbeing record the labour cost silently
  disappears. The opening scenario does define wellbeing (`scenario.ts:797`), so this is a
  save-compatibility edge, not a normal-run defect.

## Verdict

**Partially functional.** Binding to a real field is validated before cash moves and ids are unique,
but the duplicate guard is quantity-bypassable (RG-04) and the capacity/authority handling is not
durable (RG-03, RG-09).
