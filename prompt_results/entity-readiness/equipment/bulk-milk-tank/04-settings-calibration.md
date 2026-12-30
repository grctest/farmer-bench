# Stage 4 — Settings, temperature targets and calibration

**Status: partial (targets live; fresh tank starts lapsed).**
Evidence class: `source-verified`.

## Temperature thresholds

| Constant | Value | Source |
|---|---|---|
| `TANK_TEMP_TARGET_C` | 3 °C | `src/farmbench/engine/dairy-operations.ts:111` |
| `TANK_TEMP_SAFE_MAX_C` | 4 °C | :113 |
| `TANK_TEMP_FULL_DUMP_C` | 9 °C | :115 |
| `TANK_TEMP_RISE_PER_TICK_C` | 3 °C | :117 |
| `TANK_TEMP_RECOVERY_PER_TICK_C` | 1.5 °C | :119 |
| `TANK_TEMP_AMBIENT_C` | 20 °C | :121 |
| `TANK_PASSIVE_CONDUCTIVITY` | 0.12 | :123 |

`tankDumpShare` (`dairy-operations.ts:568`) is 0 ≤ 4 °C, linear 0..1 from 4 to
9 °C, and 1 ≥ 9 °C. Crossing 4 °C reduces `productUnitsPerHead` by the dump share
and crosses the sale gate; reaching 9 °C zeros `herd.productUnits` at Night and
removes the milk. These are live (see stage 9).

## Calibration seam

- `CALIBRATION_KINDS` (`src/farmbench/engine/calibration.ts`) includes
  `thermostat`; `CALIBRATION_INTERVAL_DAYS.thermostat = 180`.
- `calibrationKindsForMachine` maps `bulk_tank → ['thermostat']`
  (`src/farmbench/tools/registry/machinery-logistics.ts:95`).
- `calibrate_equipment kind=thermostat` stamps
  `machine.calibrationDays['thermostat']` and charges 1 worker hour
  (`CALIBRATION_WORKER_HOURS.thermostat = 1`); it is refused while laid-up or
  frozen.
- `bulkTankCoolerCapacityCPerTick` (`dairy-operations.ts:531`) multiplies
  removal capacity by `machineWorkRateFactor(condition)` and by
  `THERMOSTAT_LAPSE_CAPACITY_FACTOR = 0.6` when
  `calibrationOverdue('thermostat', …)` is true.
- `coolerForHerdWithTank` (`dairy-operations.ts:550`) is the single path the
  dairy tick, `get_dairy_status` and `get_machinery_status` read.

`applyCalibrationConsequences` (`src/farmbench/engine/machinery-system.ts:1288`)
does not handle the thermostat; it only applies planter/sprayer/combine/tyre
consequences to work orders. The thermostat consequence lives in the dairy path
above, so it is live.

## Caller control

No tool argument can set `tankTempC` or the thresholds. `cool_tank` sets the
temperature to 3 °C only after a 900¢ ledger debit; `bind_tank` copies no
caller temperature. `MANAGE_DAIRY` fallback admits a `tankTempC` key, but the
handler never reads it (it re-derives from `bulkTankObservation`).

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | `calibrate_equipment` admits `kind` incl. `thermostat`; `get_dairy_status` publishes target/safe-max/dump. |
| Reachable | Partial | A new tank has no thermostat stamp and is overdue on day 0 (F-TANK-01); calibration is reachable but not automatic. |
| Executed | Pass | `calibrate_equipment` stamps and charges worker hours. |
| Effective | Pass | Lapsed thermostat multiplies cooler capacity by 0.6 (temperature actually rises). |
| Observable | Pass | `get_machinery_status` publishes `calibration[].overdue` for `thermostat`. |
| Recoverable | Pass | Paid `calibrate_equipment kind=thermostat` clears the lapse. |
| Settled | Pass | Stamp persisted on the machine; calibration interval uses persisted ordinals. |

## Findings

- **F-TANK-01 (High):** a fresh tank carries no thermostat stamp, so it is
  lapsed by construction at delivery.
