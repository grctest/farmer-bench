# 4. Settings and calibration: best and worst

## Scope

Best: ballast/tyre pressure and a calibration inside its 365-day interval before a graded job. Worst: stale calibration or a mismatched implement. Verify `calibrate_equipment`, `CALIBRATION_KINDS`/`CALIBRATION_INTERVAL_DAYS`, the paired-implement outcome and `configure_machine` recording the chosen implement.

## Evidence matrix

| Gate | Tool / action (schema) | Engine symbol | Predicate / branch | Persisted state | Observation / alert | Ledger / NAV | Evidence |
|---|---|---|---|---|---|---|---|
| Calibration kinds and intervals | `calibrate_equipment` (generated schema: `machineId`, `kind`) | `src/farmbench/engine/calibration.ts#CALIBRATION_KINDS`, `CALIBRATION_INTERVAL_DAYS` | 12 kinds; `tyres` interval 365 days (the tractor's only catalogue routine); `planter` 365; sprayer 180; etc. | `machine.calibrationDays[kind] = dayOrdinal(year,day)` | `get_machinery_status` projects due/overdue day and overdue days | no cash line; worker hours accrue to labour/owner budget | `source-verified` |
| Applicability | `calibrate_equipment` | `calibrationKindsForMachine` (`tools/registry/machinery-logistics.ts`) | catalogue kind map: tractor -> `['tyres']`; mismatched kind -> `CALIBRATION_NOT_APPLICABLE` | — | rejection names `validKinds` | — | `source-verified` |
| Frozen / laid-up gate | `calibrate_equipment` | handler | `MACHINE_LAID_UP` and `FROZEN_GROUND` refuse before any worker hours/stamp | — | rejection payload | — | `source-verified` |
| Stale calibration bite | dispatch / crop completion | `planterSeedErrorPct`, `unevenEmergencePenaltyPct`, `overlapWastePct`, `calibrationFuelUpliftPct` | `crop-completion.ts` folds `planterSeedErrorPct(calibrationOverdue('planter', ...))` into `seedQuality` and population; `machinery-system.ts:1339` uses `overlapWastePct(!rtkInstalled)`; fuel uplift stacks across planter/sprayer/combine/tyres/cultivator | crop stand, seed quality, fuel burn, residue | `SPRAYER_UNCALIBRATED` notice | crop settlement | `source-verified` |
| Configure records the implement | `configure_machine` | `configureMachineToolEntry`; `checkMachineConfigure` | attachment/header resolved from owned fleet via `resolveFleetBinding`; rejects wrong power/mount/capability/crop; stamps `attachmentId`/`headerId` | `machine.attachmentId`, `machine.configure` | result publishes `switchHours`, `switchKm` | — | `source-verified` |
| Calibration not caller-forged | — | — | `calibrate_equipment` reads the `kind` and machine from persistence; no caller date accepted | — | — | — | `source-verified` |

## Stage verdict

**Fully functional (source-verified)** — calibration resets the clock, gates on travel/season, and an overdue paired implement changes persisted crop and fuel outcomes.
