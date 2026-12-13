# Stage 2 — Farm-wide install

`createInstalledSensor` installs one terminal with a unique id and no required field binding, and
duplicate installs fail non-destructively. A caller-supplied `fieldId` is accepted for this
farm-wide device and then silently disables it.

## Evidence matrix

| Item | Exact source symbol | Evidence |
|---|---|---|
| Farm-wide scope | `coverageAcres: null` (`info-sensors.ts:89`); `sensorAppliesToField` returns true for any field when coverage is null (`info-sensors.ts:117-126`) | source-verified |
| Handler accepts a field | `buy_sensor` only requires a field when `coverageAcres !== null` (`info-economy.ts:305-314`), then validates and passes any supplied field (`315-329`, `373`) | source-verified |
| Bound record | `createInstalledSensor` stores the supplied `fieldId` (`info-sensors.ts:129-153`) | source-verified |
| Consumer ignores field-bound farm-wide records | `marketSensorMultiplier` calls `sensorNoiseMultiplier(sensors, ['market_terminal'], null, current)` (`info-sensors.ts:242-247`); `sensorNoiseMultiplier` skips `sensor.fieldId !== null` when `fieldId` is null (`185-202`, line 195) | source-verified |
| Duplicate guard | `duplicateActiveSensor` matches any active farm-wide sensor regardless of field (`info-sensors.ts:171-182`, line 180) → `DUPLICATE_SENSOR` (`info-economy.ts:330-343`) | source-verified |
| Unique id | `SEN-market_terminal-<year>-<day>-<n>` (`info-economy.ts:369-376`), append-only counter | source-verified |
| Capacity | `MAX_SENSORS = 40` (`info-economy.ts:111`, `344-350`) | source-verified |
| Cash/hours errors | `INSUFFICIENT_FUNDS` (`352-362`); `NO_OPERATOR` (`363-367`, `116-131`) | source-verified |
| Mirror | `toSensorState` maps `market_terminal → 'imagery'` (`info-records.ts:34-35`); `imagery` is a valid `SensorState` kind (`invariants-sensing-marketing-water.ts:20-28`) | source-verified |
| Invariant | `assertSensors` covers `state.sensors` (`84-126`); `info.sensors` is unvalidated (`579-620`) | source-verified |

## Trace

- Public action: `buy_sensor {sensorId:'market_terminal'}` or `{..., fieldId}`.
- Handler: `info-economy.ts:280-408`.
- Engine mutation: append to `info.sensors` and `state.sensors`; owner hours via `addOwnerHours`.
- Scheduler/Night: no aging, disposal or pruning.
- Persisted state: both sensor arrays.
- Observation: `get_sensors` lists the terminal with `fieldId` if one was supplied.
- Ledger/NAV: cash debit (stage 5).
- Evidence: source-verified.

## Findings

- **MT-01 (Medium):** passing `fieldId` to a farm-wide terminal is accepted and persisted, but
  `marketSensorMultiplier(..., fieldId: null)` skips field-bound records
  (`info-sensors.ts:195`), so the 12,000¢ terminal never reduces market noise; worse,
  `duplicateActiveSensor` treats it as the farm-wide terminal and blocks any replacement purchase
  for 1,825 days (`info-sensors.ts:180`, `info-economy.ts:330-343`).
- **MT-02 (Medium):** `MAX_SENSORS` counts expired records forever (append-only array, no disposal
  tool), permanently consuming the 40-slot pool.
- **MT-03 (Medium):** the duplicate check runs once before the `quantity` loop
  (`info-economy.ts:330-343`, `369-376`), so `quantity > 1` installs multiple farm-wide terminals;
  `sensorNoiseMultiplier` dedupes by sensorId+field (`info-sensors.ts:196-199`), so extra units add
  no precision but consume cash, hours and NAV capacity.
- **MT-05 (Low):** `info.sensors` is outside invariant coverage (`invariants-sensing-marketing-water.ts:579-620`).
- **MT-06 (Low):** `addOwnerHours` silently no-ops without a wellbeing record
  (`info-common.ts:39-51`) while the handler reports hours (`info-economy.ts:402`).

## Verdict

**Partially functional.** Farm-wide install and duplicate rejection work, but the field-binding trap
(MT-01) can turn a purchase into a dead, replacement-blocking record.
