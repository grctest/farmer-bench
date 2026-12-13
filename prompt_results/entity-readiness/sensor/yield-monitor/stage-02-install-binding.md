# Stage 2 — Install and binding

`createInstalledSensor` binds the monitor to one real field with a unique id, and unbound or
duplicate installs fail non-destructively. The duplicate guard is quantity-bypassable.

## Evidence matrix

| Item | Exact source symbol | Evidence |
|---|---|---|
| Field requirement | `sensorAppliesToField` `info-sensors.ts:117-126` (coverage 120 ⇒ field required) | source-verified |
| Handler pre-check | `VALIDATION_ERROR {field:'field_id'}` (`info-economy.ts:305-314`) | source-verified |
| Real field | `state.fields.find`; `UNKNOWN_FIELD` before cash (`info-economy.ts:315-326`) | source-verified |
| Bound record | `createInstalledSensor` `info-sensors.ts:129-153` (expiry = install + 3,650 days) | source-verified |
| Unique id | `SEN-yield_monitor-<year>-<day>-<n>` (`info-economy.ts:369-376`), monotonic append-only counter | source-verified |
| Duplicate guard | `duplicateActiveSensor` `info-sensors.ts:171-182` called at `info-economy.ts:330-343` | source-verified |
| Capacity | `MAX_SENSORS = 40` (`info-economy.ts:111`, `344-350`) | source-verified |
| Cash/hours errors | `INSUFFICIENT_FUNDS` (`352-362`); `NO_OPERATOR` (`363-367`, `116-131`) | source-verified |
| Mirror | `toSensorState` maps a non-rain-gauge field device to `yield_monitor` kind (`info-records.ts:36-38`); written to `state.sensors` and `info.sensors` (`info-economy.ts:383-394`) | source-verified |
| Invariant | `SENSOR_KINDS` includes `yield_monitor` (`invariants-sensing-marketing-water.ts:20-28`); `assertSensors` covers `state.sensors` (`84-126`) but not `info.sensors` | source-verified |

## Trace

- Public action: `buy_sensor {sensorId:'yield_monitor', fieldId, quantity}`.
- Handler: `info-economy.ts:280-408`.
- Engine mutation: append to both sensor arrays; owner hours via `addOwnerHours`.
- Scheduler/Night: no aging, disposal or pruning of installed monitors.
- Persisted state: `info.sensors`, `state.sensors`.
- Observation: `get_sensors` active/expired lists.
- Ledger/NAV: cash debit (stage 5).
- Evidence: source-verified.

## Findings

- **YM-03 (Medium):** `duplicateActiveSensor` runs once before the `quantity` loop
  (`info-economy.ts:330-343` vs `369-376`), so `quantity: 2` installs two active monitors on one
  field; `sensorNoiseMultiplier` dedupes by sensorId+field (`info-sensors.ts:192-200`) so the second
  unit adds no precision while consuming cash, hours and NAV capacity.
- **YM-04 (Medium):** `MAX_SENSORS` counts expired records forever (append-only `info.sensors`, no
  disposal tool), so the 40-slot pool is permanently consumed by dead devices.
- **YM-07 (Low):** `info.sensors` is outside invariant coverage (`assertInfoNetworkExtendedState`
  validates subscriptions/advice reads only, `invariants-sensing-marketing-water.ts:579-620`).
- **YM-08 (Low):** `addOwnerHours` silently no-ops without an `extendedSystems.wellbeing` record
  (`info-common.ts:39-51`) while the handler still reports `ownerHours` (`info-economy.ts:402`).

## Verdict

**Partially functional.** Real-field binding and unique ids pass; the duplicate guard (YM-03) and
capacity durability (YM-04) do not.
