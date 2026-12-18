# Stage 4: Settings and calibration: best and worst

**Stage verdict: Partially functional.** The calibration clock is real and consumed, but the tractor's configure surface cannot express several handler inputs and some configure rejections escape the registered code set. Evidence classes: **source-verified**; no **runtime-probed** claim.

## Fixed configuration reasoned about

Seed `ut75-audit-2026`; ruleset `realism_v1`; canonical opening; horizon 365 days / 1,460 ticks. No runtime probe.

## Evidence matrix

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | `calibrate_equipment` (order 69), `configure_machine` (47.5), `clean_implement` (69.5) registered once. |
| Reachable | PASS | No availability predicate; the tractor maps to calibration kind `tyres` through its catalog kind. |
| Executed | PASS | The handler stamps `calibrationDays[kind]` and consumes worker hours; the machinery tick reads the stamp. |
| Effective | PARTIAL | Overdue tyres raise fuel burn (8%) and overdue planter calibration changes the persisted stand; but configure cannot express all documented settings (UT-M3). |
| Observable and recoverable | PASS | Status publishes `calibrationDays`; `PLANTER_UNCALIBRATED`, `SPRAYER_UNCALIBRATED`, `CULTIVATOR_DEPTH_UNCALIBRATED`, `IRRIGATION_UNCALIBRATED` notices name the tool. |
| Settled and durable | PASS | Stamp is a day ordinal on the machine; overdue maths is ordinal-based across years. |
| Repeatable and economical | NOT VERIFIED | No fixed-seed run. |

## Complete trace

| Field | Detail |
|---|---|
| Tool/action and exact schema | `calibrate_equipment` (`calibrateToolEntry`, order 69, action `calibrate`, phase `M/A/E`; schema keys `machineId`, `kind`, `workerId`/`worker_id`/`operatorId`/`operator`); `configure_machine`; `clean_implement`. |
| Registration and availability predicate | Spread into `machineryToolEntries`; no `available()` predicate; phase is the only gate. |
| Handler | `src/farmbench/tools/registry/machinery-logistics.ts#calibrateToolEntry.invoke`; `src/farmbench/tools/registry/machinery-configure.ts#configureMachineToolEntry.invoke`. |
| Engine mutation | `calibrationDays[kind] = dayOrdinal(yearIndex, day)`; configure stamps `attachmentId`/`headerId`/`configure` and posts option price. |
| Scheduler/Night caller | `src/farmbench/engine/machinery-system.ts#regimeFuelUplift` and `#applyCalibrationConsequences`; `src/farmbench/engine/crop-completion.ts` planter seed-error fold at harvest. |
| Persisted state and invariants | `machine.calibrationDays` (`Readonly<Record<string, number>>`), `machine.configure.{attachmentId,headerId,installedOptions,ballastKg,tyrePressureKpa,implementWeightKg,seedPlateId}`, `combineSettings`, `installedFieldId`, `applicationRateMmPerHour`. |
| Observation | `get_machinery_status` `calibrationDays`; calibration notices; `preWorkQuote` (`weightUpliftPct`, `optionsPriceCents`, `burnPer100BaseL`, `repairQuoteCents`). |
| Ledger/NAV settlement | Calibration posts no cash: worker hours accrue pay through `updateWorkerDay` (owner hours are unpriced). Overdue sprayer posts `crop_protection`/`cash` waste; factory options post `equipment`/`cash`. |
| Exact source symbols | `src/farmbench/engine/calibration.ts#CALIBRATION_KINDS`, `#CALIBRATION_INTERVAL_DAYS`, `#calibrationOverdue`, `#tyreFuelUpliftPct`, `#overlapWastePct`, `#planterSeedErrorPct`, `#unevenEmergencePenaltyPct`; `src/farmbench/engine/machinery.ts#checkMachineConfigure`; `src/farmbench/engine/machinery-system.ts#applyCalibrationConsequences`. |
| Evidence class | Source-verified. |

## Entity-specific checks

- **Applicable kinds.** `calibrationKindsForMachine` maps catalog kind `tractor` to `['tyres']`; `CALIBRATION_INTERVAL_DAYS.tyres` is 365. A wrong kind is refused with `CALIBRATION_NOT_APPLICABLE` and the valid kinds.
- **Clock reset.** The stamp is the current absolute day ordinal; `calibrationOverdue` treats a missing stamp as overdue from day 1 and is strict `>= interval`. A second calibration on the same day just rewrites the same ordinal.
- **Persisted outcome for the tractor.** Overdue `tyres` feeds `calibrationFuelUpliftPct({tyresOverdue})` → 8% extra burn on every progressed order (`regimeFuelUplift`), which changes the tank draw and the posted fuel cost. The paired planter's overdue calibration instead changes `seedErrorPct` (12%) → `unevenEmergencePenaltyPct` → persisted stand quality/population at planting completion.
- **RTK / overlap.** `overlapWastePct(!rtkInstalled)` is 7.5% when the sprayer lacks the `guidance_rtk_kit` factory option. The option is installable on any machine (no required capability), so the best case is real.
- **Gates.** Calibration refuses a laid-up machine (`MACHINE_LAID_UP`) and a freezing day (`FROZEN_GROUND`) before writing hours or stamps.
- **Configure authority.** Configure stamps engine-resolved attachment/header equipment ids (from the fleet record), not caller labels; the power check reads the bound tractor's catalog `power_hp`.
- **Schema gap.** The provider-facing `configure_machine` schema omits `subTask`, `actualLoadT`, `misuseOverride`, `applicationRateMmPerHour` and the combine setting keys even though the handler reads them (UT-M3).
- **Code gap.** A wrong/overloaded loader attachment makes `checkMachineConfigure` return `WRONG_ATTACHMENT`/`LOADER_OVERLOAD`, which are not registered result codes; the dispatcher then records a `HARNESS_ERROR` (UT-M4).

## Findings

- UT-M3, UT-M4 - see [findings-and-fixes.md](findings-and-fixes.md).
