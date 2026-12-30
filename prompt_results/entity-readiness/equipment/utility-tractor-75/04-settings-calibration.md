# 4. Settings and calibration (best and worst)

## Scope

Ballast/tyre pressure configuration, `calibrate_equipment` kinds and 365-day tyre interval for the tractor, the effect of overdue calibration on persisted outcomes, and `configure_machine` recording the actual implement.

## Evidence matrix

| Requirement | Exact source symbol(s) | Evidence class | Result |
|---|---|---|---|
| `calibrate_equipment` exists with `CALIBRATION_KINDS` | `src/farmbench/engine/calibration.ts#CALIBRATION_KINDS` (39); `tools/registry/machinery-logistics.ts#calibrateToolEntry` (122) | source-verified | Pass |
| Tractor is calibrated for `tyres` with a 365-day interval | `calibration.ts#CALIBRATION_INTERVAL_DAYS.tyres = 365`; `calibrationKindsForMachine` `byKind.tractor = ['tyres']` | source-verified | Pass |
| Calibration resets the clock | `calibrate_equipment` stamps `calibrationDays[kind] = dayOrdinal(yearIndex, day)` and returns `nextDueDay` | source-verified | Pass |
| Overdue calibration changes a persisted outcome | `calibrationOverdue` (293) → `calibrationFuelUpliftPct` (375) `SOFT_TYRE_FUEL_UPLIFT_PCT=0.08` → `regimeFuelUplift` → `machineFuelBurnL`; `TYRES_UNCALIBRATED` notice; planter overdue → `planterSeedErrorPct=0.12` → persisted `cropStand.seedQuality`/`yieldPotentialPerAcre` via `applyCropWorkOrderCompletion` | source-verified | Pass |
| Overdue planter persistence | `src/farmbench/engine/crop-completion.ts` (plant machine / attachment calibration source, `planterSeedErrorPct`, `unevenEmergencePenaltyPct`) | source-verified | Pass |
| Over-tier attachment refused | `checkMachineConfigure` (894); `machineCapabilityVerdict` | source-verified | Pass |
| `configure_machine` records the chosen implement, not a caller label | `configure_machine` resolves the fleet record and stamps `attachmentId`/`headerId`; catalog row found by the machine's `equipmentId` | source-verified | Pass |
| Ballast/tyre pressure stamp | `configure_machine` writes `configure: { ballastKg, tyrePressureKpa, ... }`; `invariants-foundation.ts#assertMachineSeams` bounds to `MACHINE_PHYSICS_BOUNDS`; `crop-operations.ts#machinePhysicsForOrder` reads it for compaction | source-verified | Pass |
| Calibration gated while laid-up/frozen | `calibrate_equipment` returns `MACHINE_LAID_UP` / `FROZEN_GROUND` before any worker-hours stamp | source-verified | Pass |
| Worker-hours cost | `CALIBRATION_WORKER_HOURS.tyres = 0.5`; `updateWorkerDay` for hired hands; owner hours into wellbeing | source-verified | Pass |

## End-to-end trace

| Layer | Detail |
|---|---|
| Public tool/action & schema | `calibrate_equipment` (order 69, M/A/E; closed schema generated from handler keys; requires `machineId`/`machine_id` + `kind`, optional `workerId`/`worker_id`/`operatorId`); `configure_machine` (47.5). |
| Registration / availability | `machineryToolEntries` in `src/farmbench/tools/registry/machinery.ts` spreads `calibrateToolEntry` and `configureMachineToolEntry`; `availableToolsForState` phase-admitted M/A/E (no extra predicate). |
| Handler | `calibrate_equipment` checks `CALIBRATION_KINDS`, applicability, lay-up/freeze gates, resolves optional worker (`NO_OPERATOR`/`OPERATOR_EXHAUSTED`), accrues worker hours, then stamps the calibration day. `configure_machine` resolves the fleet record, calls `checkMachineConfigure`, stamps the pairing, options, ballast/tyre/weight, and switch hours. |
| Engine mutation | `machine.calibrationDays[kind] = ordinal`; `machine.configure` fields (`attachmentId`, `ballastKg`, `tyrePressureKpa`, `implementWeightKg`, `installedOptions`, `seedPlateId`, ...). |
| Scheduler / Night caller | `machinery-system.ts#regimeFuelUplift` reads overdue calibrations per working order each tick; `applyCalibrationConsequences` emits `TYRES_UNCALIBRATED` (and planter/sprayer/combined notices); `applyCropWorkOrderCompletion` persists the planter stand penalty. |
| Persisted state & invariants | `machine.calibrationDays` (a day-ordinal map), `machine.configure` (bounded by `MACHINE_PHYSICS_BOUNDS`), `cropStand.seedQuality`/`yieldPotentialPerAcre`. Invariants: configure bounds checked in `assertMachineSeams`. |
| Observation / alert | `get_machinery_status` projects each calibration kind with `lastCalibratedDay`, `dueDay`, `overdueDays`, `overdue`; `get_observation` includes the `TYRES_UNCALIBRATED`/`PLANTER_UNCALIBRATED` notice with `calibrate_equipment` as the enabling tool. |
| Ledger / NAV settlement | Calibration itself posts no cash line (worker pay accrues through `updateWorkerDay`; owner hours go to wellbeing); the overdue effect is a higher fuel burn (scaled at refuel purchase / inventory draw) and lower stand quality at harvest. |
| Exact source symbol(s) | `engine/calibration.ts#CALIBRATION_KINDS`, `#CALIBRATION_INTERVAL_DAYS`, `#CALIBRATION_WORKER_HOURS`, `#calibrationOverdue`, `#planterSeedErrorPct`, `#unevenEmergencePenaltyPct`, `#calibrationFuelUpliftPct`; `tools/registry/machinery-logistics.ts#calibrateToolEntry`; `tools/registry/machinery-configure.ts#configureMachineToolEntry`; `engine/machinery-system.ts#regimeFuelUplift`, `#applyCalibrationConsequences`; `engine/crop-completion.ts`. |

## Notes

- The tractor's only applicable calibration is `tyres`; its overdue share is a +8% fuel uplift (`SOFT_TYRE_FUEL_UPLIFT_PCT`) rather than an `overlapWastePct` field. The paired `planter_8row` carries the persisted `planter` calibration and turns overdue into a persisted stand-quality and yield-potential penalty (`planterSeedErrorPct = 0.12`, squared into `unevenEmergencePenaltyPct`).
- Best practical configuration is a recalibrated tyre clock plus ballast/tyre pressure inside `MACHINE_PHYSICS_BOUNDS`, which reduces compaction uplift in `machinePhysicsForOrder` and avoids the 8% burn penalty; a wrong/over-tier attachment is refused at configure/bind.

## Stage status

**Fully functional** (source-verified): settings/calibration are live, state-derived and consequential. No runtime probe.
