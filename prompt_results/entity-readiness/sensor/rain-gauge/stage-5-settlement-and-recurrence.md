# Stage 5 — Settlement and recurrence

## Scope

The purchase posts exactly one cash expense, `sensorResidualCents` prices the
installed device without minting value, and the gauge persists through the year
boundary and into NAV once.

## Trace

### Purchase settlement (once)

`buy_sensor` order 79 calls
`payCash(state, costCents, 'Sensor purchase: rain_gauge', 'equipment')`
(`tools/registry/info-common.ts#payCash`). That posts one ledger entry:

- debit `equipment` 18,000 cents;
- credit `cash` 18,000 cents;
- `finance.cashCents` recomputed from the ledger via `accountBalanceCents`.

There is no second post for owner hours (hours are a capacity debit, not cash)
and no per-tick accrual of the purchase.

The `equipment` account is an operating debit, not an asset bucket in NAV; NAV
carries the device through the dedicated `sensors` bucket below, so the
purchase is not counted twice.

### NAV (once, bounded)

`src/farmbench/engine/scoring.ts#sensorCapitalCents` (called from the NAV
assembly at the `const sensors = sensorCapitalCents(state)` site):

- iterates `state.sensors` (the `SensorState` mirror);
- skips records with `active !== true`;
- resolves the catalog definition by `sensorId`;
- derives expiry from `installedYearIndex/installedDay + lifetimeDays`
  (1,825 days for the rain gauge) — the catalogue lifetime is the single expiry
  authority, because the mirror never clears `active`;
- adds `definition.costCents` (18,000) while unexpired;
- falls back to `src/farmbench/engine/info-sensors.ts#sensorResidualCents(kind)`
  when the definition is missing (map `soil_moisture → rain_gauge → 18,000`).

Residual ≤ purchase cost by construction, so buying a gauge cannot mint NAV.
Holding basis carries 1.0× (`scoring.ts` `sensors: 1`) and the forced-liquidation
basis carries 0.5× (`scoring.ts` `sensors: 0.5`), matching the other capital
buckets. `sensorCapitalCents` is also folded into the liquidation recovery
(`insolvencyRecovery` `equipment` line).

`get_nav_breakdown` (`tools/registry/observability.ts`) exposes
`sensors: nav.sensors ?? 0`, so an agent can see the bucket.

### Observation of the residual

`get_sensors` returns `residualBySensorId` computed from
`sensorDefinition(sensor.sensorId).costCents`; `sensorResidualCents` is the
NAV fallback. Both read the same catalog so they cannot disagree on a known
device (RG-02/RG-03 drift is corrected: the residual uses the installed public
kind mapping `soil_moisture → rain_gauge` for the fallback, and the catalog for
the live path).

### Durability and recurrence

- Installs persist on `state.extendedSystems.infoNetwork.sensors` and
  `state.sensors`; both are part of the persisted `FarmState` and validated by
  `engine/state/invariants-sensing-marketing-water.ts#assertSensors`
  (id uniqueness, non-empty `sensorId`, `kind` in `SENSOR_KINDS`, valid
  install dates, bounded `accuracy`/`drift`, boolean `active`).
- Expiry is `installedAt + 1,825` days. Over a 365-day run the gauge never
  expires, so it survives the year boundary and carries its 18,000 cents into
  the terminal NAV. `activeSensors` (`#activeSensors`, `infoNotExpired`) keeps
  listing it.
- A second, equivalent gauge on another field is legal (scoped duplicate
  guard). A replacement after expiry is legal because `duplicateActiveSensor`
  uses `activeSensors` (`tests/duplicate-installs.test.ts` pins this at the
  helper level).
- `advanceSensorDriftNight` (`engine/sensor-irrigation.ts`, called from
  `engine/machinery-system.ts` on the Night tick) accrues `0.02`/day drift for
  `soil_probe|soil_moisture|weather_station`. Because the rain gauge mirrors to
  `soil_moisture`, it accrues drift, raises a `SENSOR_DRIFT_DUE` notice with
  `enablingTool: 'recalibrate_sensor'`, and can be recalibrated for
  `SENSOR_RECALIBRATION_COST_CENTS` (3,500) with a bounded recovery curve.
  This widens the moisture advice band over time — again only because of the
  mirrored kind (RG-04).
- Guard paths: insufficient cash (`INSUFFICIENT_FUNDS` naming
  `borrow_operating_line`), operator-hour cap (`NO_OPERATOR`), duplicate
  (`DUPLICATE_SENSOR`), cap (`LIMIT_REACHED`, `MAX_SENSORS = 40`) are all
  non-destructive.

### Technical support vs economic viability

- Technical support (source-verified): the settlement, residual and durability
  path exists and is consistent.
- Economic viability: **not re-probed**. At 18,000 cents plus 1 owner hour it
  is the cheapest field device, and its benefit is a 0.72 scouting-band
  multiplier whose payoff depends on the agent's scouting volume and on
  whether the moisture paths actually use it (RG-04). A fixed-seed 365-day
  run was not executed, so no return claim is made.

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| One cash debit / equipment counter-entry per purchase | source-verified | `info-economy.ts` order 79 → `info-common.ts#payCash` |
| Sensor NAV bucket adds catalog cost while unexpired, bounded by purchase price | source-verified | `scoring.ts#sensorCapitalCents`, `#sensorResidualCents` |
| Residual helper maps `soil_moisture` to the 18,000-cent rain gauge | source-verified | `info-sensors.ts#sensorResidualCents` |
| NAV exposes the bucket and applies a 0.5 grade on liquidation | source-verified | `scoring.ts` markdown map, `observability.ts` (`sensors: nav.sensors ?? 0`) |
| Sensor records persist and are invariant-checked | source-verified | `state/invariants-sensing-marketing-water.ts#assertSensors` |
| Lifetime (1,825 days) outlives the 365-day horizon | source-verified | `SENSOR_CATALOG`, `#createInstalledSensor` |
| Expired installs free the replacement slot | source-verified + committed-artifact | `#duplicateActiveSensor`; `tests/duplicate-installs.test.ts` |
| Night drift + recalibration path applies to the mirrored gauge | source-verified | `sensor-irrigation.ts#advanceSensorDriftNight`, `#recalibrateSensor`; `machinery-system.ts` |

## Status

**Fully functional** (source-verified): settlement posts once, NAV prices the
device without minting, and the install persists through the year boundary. Not
runtime-probed, so the economic result is unestablished.
