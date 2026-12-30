# 4. Settings and calibration: best and worst

## Scope

Best: correct load securement, tyre pressure and calibration inside the 365-day tyre
interval. Worst: overweight axle, stale calibration, or a load beyond 25 short tons.
Verify `calibrate_equipment` (`CALIBRATION_KINDS` / `CALIBRATION_INTERVAL_DAYS`) resets the
clock and that `configure_machine` records the trailer configuration rather than trusting a
caller label; an overloaded or misconfigured truck is refused with an actionable correction.

## Evidence matrix

| Stage gate | Public tool / symbol | Exact source | Handler | State mutation | Observation / ledger | Evidence |
|---|---|---|---|---|---|---|
| Calibration kinds | `src/farmbench/engine/calibration.ts#CALIBRATION_KINDS` | includes `'tyres'`; `calibrationKindsForMachine` maps `truck: ['tyres']` | `calibrate_equipment` (`machinery-logistics.ts:122`) | `calibrationDays['tyres'] = dayOrdinal` | `get_machinery_status.calibration` rows (due/overdue) | source-verified |
| Tyre interval | `CALIBRATION_INTERVAL_DAYS` | `tyres: 365` | `calibrate_equipment` | resets the 365-day clock | overdue projection | source-verified |
| Tyre effect | `tyreFuelUpliftPct` (`calibration.ts:353`) | +8% fuel uplift when overdue | wear/fuel tick | fuel burn uplift | status row | source-verified |
| Calibration gates | `calibrate_equipment` | rejects laid-up (`MACHINE_LAID_UP`), freezing (`FROZEN_GROUND`), wrong kind (`CALIBRATION_NOT_APPLICABLE`) | handler | worker-hours via `updateWorkerDay`; owner hours | — | source-verified |
| Configure | `configure_machine` (`machinery-configure.ts:148`) | attachment/header/installedOptions/implementWeightKg/installedFieldId | `checkMachineConfigure` | stamps `attachmentId`/`headerId`/`configure` | `get_machinery_status.configure` | source-verified |
| Trailer configuration | — | **no trailer seam exists** | — | — | — | finding F-GT-07 |
| Load limits | `haulLoadGate` / `haulComplianceVerdict` | 25 t payload, 15,000 lb spring axle | `haul_load`/activate | — | `PAYLOAD_EXCEEDED` / `SPRING_FROST_AXLE_LIMIT` | source-verified |

## Trace

- `calibrate_equipment` validates `kind` against `CALIBRATION_KINDS`, maps the truck to
  `['tyres']` via `calibrationKindsForMachine`, rejects a laid-up or freezing-day call before
  any write, accrues `CALIBRATION_WORKER_HOURS['tyres'] = 0.5` through the labour path, and
  stamps `calibrationDays['tyres']`. `get_machinery_status` derives `dueDay = last + 365`,
  `overdue`, and `overdueDays` from that stamp.
- `configure_machine` validates power/capability/header crop-scope and stamps the pairing on
  the machine. It has no trailer-configuration concept: the truck is not an implement/header
  carrier, and the only truck calibration is `tyres`. This does not satisfy the prompt's
  expectation of a persisted "trailer configuration" (finding F-GT-07).
- An overweight axle is refused at `haulLoadGate`/`activateOperationWorkOrder` with the
  measured `capacityBu`, `axleLimitLb` and `perAxleLb`, and an actionable
  `reduce_bushels`/`reschedule` hint.

## Status

- Evidence: `source-verified`; runtime not probed.
- Outcome: **Partially functional**. Tyre calibration is live and resets the 365-day clock;
  there is no trailer-configuration seam, and load compliance relies on the flat 56 lb/bu
  payload weight (F-GT-03).
- Findings: F-GT-07 (no trailer configuration), F-GT-03 (payload test weight).

