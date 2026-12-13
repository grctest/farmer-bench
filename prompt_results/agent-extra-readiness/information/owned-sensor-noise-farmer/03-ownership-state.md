# Stage 3 - Ownership state

Verdict: **works** for persistence; the sensing mirror never expires.

## What the stage promises

The purchase marks the sensor owned and persists it for later ticks.

## What the code does

- `buy_sensor` writes the same install into two stores
  (`src/farmbench/tools/registry/info-economy.ts:382-394`):
  - `extendedSystems.infoNetwork.sensors`: `InstalledSensor` records built by
    `src/farmbench/engine/info-sensors.ts#createInstalledSensor` (129-153) with
    `expiresYearIndex`/`expiresDay` from `lifetimeDays`;
  - `state.sensors`: `SensorState` records via `toSensorState`
    (`src/farmbench/tools/registry/info-records.ts:28-51`) with `active: true`,
    `accuracy = 1 - noiseMultiplier`, `drift: 0` and no expiry fields.
- Persistence: both are plain FarmState fields, carried through the state
  spreads of later tools.
- Expiry: `activeSensors` filters the info store by `infoNotExpired`
  (`info-sensors.ts:156-169`); the sensing mirror has no expiry and
  `active` is never cleared (`src/farmbench/engine/scoring.ts:400-404` notes
  this).

## What works

- The purchase is durable: later ticks read `info.sensors` for multipliers and
  `state.sensors` for irrigation advice.
- Duplicate protection uses the expiry-aware info store
  (`duplicateActiveSensor`, info-sensors.ts:171-182).

## What is missing

- The two stores can disagree after the catalog lifetime: the info side expires,
  while `state.sensors` stays `active: true` forever. This is the root of
  SN-03 (expired sensors still tighten irrigation advice).

Runtime: **not re-probed**.
