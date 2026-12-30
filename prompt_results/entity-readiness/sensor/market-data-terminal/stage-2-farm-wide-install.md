# Stage 2 — Farm-wide install

## Scope

`createInstalledSensor` installs one terminal with a unique id and no field binding; duplicate installs fail non-destructively.

## Install contract

| Item | Detail | Source |
|---|---|---|
| Constructor | `createInstalledSensor({id, sensorId, fieldId, installedAt, farm?})` computes `expiresYearIndex/Day` from `lifetimeDays` and copies `noiseMultiplier`, `coverageAcres`, `costCents` from the catalog | `src/farmbench/engine/info-sensors.ts:147-171` |
| Field applicability | `sensorAppliesToField` returns `true` for `coverageAcres === null` (farm-wide) and ignores `farm`; field devices require a valid field id | `info-sensors.ts:134-144` |
| Farm-wide scope in the tool | `fieldScope = coverageAcres === null || fieldId.length === 0 ? null : fieldId`; the installed record receives `fieldScope` (so a farm-wide device is stored with `fieldId: null` even when the caller passed a field) | `src/farmbench/tools/registry/info-economy.ts:332-335,389` |
| Unique id | `SEN-${sensor.id}-${yearIndex}-${day}-${(info.sensors?.length ?? 0) + index + 1}` | `info-economy.ts:387` |
| Duplicate guard | `duplicateActiveSensor(activeInstalled, sensor.id, fieldScope, current)` — matches `sensorId` and (farm-wide: any, field: same field); `undefined` required to proceed | `info-sensors.ts:189-200`; `info-economy.ts:338-358` |
| Failure is non-destructive | duplicate branch returns `{ state, code: 'DUPLICATE_SENSOR', data }` without calling `payCash`, `addOwnerHours`, or `withInfo` | `info-economy.ts:344-358` |
| Expired installs do not block | `activeSensors` filters on `infoNotExpired`; `duplicateActiveSensor` is called over `activeInstalled` | `info-sensors.ts:174-187`; `info-economy.ts:336` |
| Cap | `activeInstalled.length + quantity > MAX_SENSORS` (40) → `LIMIT_REACHED` (expired records do not count) | `info-economy.ts:360-366` |
| Persistence | info record in `extendedSystems.infoNetwork.sensors`; public mirror in `state.sensors` via `toSensorState` (`market_terminal` → mirror kind `imagery`, `accuracy = 1 - 0.7 = 0.3`, `drift: 0`, `active: true`, `coverageAcres: 0`, no `fieldId`) | `src/farmbench/tools/registry/info-records.ts:28-55` |
| Invariants | mirror validated by `assertSensors` (bounded ≤ 400, non-empty unique ids, `SENSOR_KINDS`) | `src/farmbench/engine/state/invariants-sensing-marketing-water.ts:86-114` |

## Duplicate and recovery path

- A second `buy_sensor` for `market_terminal` (same farm-wide scope) returns `DUPLICATE_SENSOR` and leaves cash, owner hours, ledger, and both sensor arrays unchanged (the handler returns the original `state` reference).
- `quantity > 1` is refused by the same guard (so the 1..10 quantity range never produces multi-unit installs).
- There is no `sell_sensor`/`remove_sensor` tool in `src/`; a purchased terminal can only be left to expire (1,825 days) or be replaced after expiry. Expired records remain in `infoNetwork.sensors` and in `get_sensors.expired` forever (see F7).
- Re-purchase after expiry is permitted because the duplicate guard runs over active sensors; the new id suffix uses `info.sensors.length`, so ids stay unique.

## Evidence matrix

| Claim | Evidence class | Source symbol |
|---|---|---|
| Farm-wide device is stored with `fieldId: null` even when `field_id` is passed | source-verified | `info-economy.ts:332-335,389` |
| Exactly one active unit per sensor/scope is enforced; multi-unit orders are refused | source-verified | `info-economy.ts:338-358` |
| Duplicate failure posts no cash/hours and no sensor record | source-verified | `info-economy.ts:344-358` |
| Expired sensors do not block a new install | source-verified | `info-sensors.ts:174-200`; `info-economy.ts:336` |
| Seed `'dup-sensor-farm-wide-field'` installed a weather station with field id `'f1'` and the persisted record had `fieldId: null` | committed-artifact | `tests/duplicate-installs.test.ts:115-128` |
| Seed `'dup-sensor-quantity'` refused `quantity: 2` with `DUPLICATE_SENSOR` and no debit | committed-artifact | `tests/duplicate-installs.test.ts:96-113` |

## Latent edge (not reachable through the public tool today)

`createInstalledSensor` itself does not coerce `fieldId` to `null` for a farm-wide definition. A persisted rich record carrying `fieldId: 'f1'` for `market_terminal` would be inert in `sensorNoiseMultiplier` (the farm-wide query passes `fieldId = null`, and the loop skips records with a non-null `fieldId`) while `duplicateActiveSensor` would still treat it as an active farm-wide unit (`coverageAcres === null`) and block replacement. The tool now normalizes `fieldScope` to `null`, so this only affects legacy/hand-crafted state (F2).

## Outcome

Farm-wide install is functional in source: one terminal, unique id, no field binding, non-destructive duplicate refusal, expiry handled.

