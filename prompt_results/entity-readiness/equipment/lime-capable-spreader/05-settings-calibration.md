# Stage 5 — Settings and calibration (`spread` is not a bogus overdue interval)

**Stage verdict: Fully functional.** Evidence: source-verified. No runtime probe.

`CALIBRATION_KINDS` has no `spreader` entry, so a spreader never gets an invented overdue interval; published intervals are planter 365, sprayer 180, combine 365, tyres 365 (plus five other kinds). `applyCalibrationConsequences` changes state for genuine sprayer/planter/till/baler breaches. For lime, width and rate are locked at booking and `expectedPhDelta` is disclosed before tonnage is spent, while tyre pressure is handled only through the shared `tyres` kind where exposed.

## Evidence matrix

| Gate | Verdict | Primary source symbol | Evidence class | Note |
|---|---|---|---|---|
| Exposed | Pass | `tools/registry/machinery-logistics.ts#calibrateToolEntry`; `engine/calibration.ts#CALIBRATION_KINDS` | source-verified | `calibrate_equipment` requires a catalog-applicable kind; no `spreader` kind exists. |
| Reachable | Pass | `machinery-system.ts#applyCalibrationConsequences` (1215–) | source-verified | Runs on the tick for active/complete orders with persisted `calibrationDays`. |
| Executed | Pass | `applyCalibrationConsequences` sprayer/planter/till/baler branches | source-verified | Over-application waste debits `crop_protection` and posts a notice; planter emergence notice. |
| Effective | Pass | `applyLime` expected-pH calculation in `createLimeWorkOrder` (205–211) | source-verified | Mis-set rate visible as `expectedPhDelta` and a warning before tons spent; rate locked at completion. |
| Observable/recoverable | Pass | `get_machinery_status` `calibrationDays`, `CALIBRATION_STATUS` notice enabling tool `calibrate_equipment` | source-verified | No phantom spreader due date; tyres/sprayer/planter dues disclosed. |
| Settled/durable | Pass | `applyCalibrationConsequences` ledger posts once via once-keyed notices | source-verified | No double charge. |
| Repeatable/economical | Pass (technical) | `calibrationOverdue` (calibration.ts 162–174, 298–319) | source-verified | Intervals state-derived; economics not claimed. |

## Complete trace

- **Public tool/action + exact schema.** `calibrate_equipment` (machinery/logistics, `calibrate`, `M/A/E`) requires `kind` ∈ `CALIBRATION_KINDS`; `apply_lime` schema exposes `tonsPerAcre` and `incorporationPlanned` but no spreader calibration kind; `get_machinery_status` reads `calibrationDays`.
- **Registration and availability.** `calibrateToolEntry` is concatenated into `machineryToolEntries` (registry/machinery.ts 1944); catalog-applicable kind gate at `machinery-logistics.ts#calibrateToolEntry`.
- **Handler.** `calibrate_equipment` validates the kind against `MACHINE_FACTORY_OPTIONS`/catalog and stamps `calibrationDays[kind]`; `createLimeWorkOrder` computes `expectedPhDelta = round((applyLime(soil, effectiveRate).ph - soil.ph)×1000)/1000` with `effectiveRate = incorporationPlanned ? rate : max(0.05, rate×0.3)` and returns `workingWidthM` from the catalog.
- **Engine mutation.** `engine/calibration.ts#CALIBRATION_KINDS` (39–52), `#CALIBRATION_WORKER_HOURS` (58–73), `#CALIBRATION_INTERVAL_DAYS` (76–89: planter 365, sprayer 180, combine 365, tyres 365), `#calibrationOverdue` (162–174, 298–319), `#SOFT_TYRE_FUEL_UPLIFT_PCT`/`#tyreFuelUpliftPct` (277, 353); `machinery-system.ts#applyCalibrationConsequences` (1215–).
- **Scheduler/Night caller.** `createMachinerySystem` calls `applyCalibrationConsequences(next, clock, seed)` at line 665 on every tick; tyre fuel uplift feeds the fuel draw at 386–408.
- **Persisted state and invariants.** `machine.calibrationDays` map; `order.effectData` rate/width; `assertStateInvariants` post-invoke.
- **Observation/alert.** `CALIBRATION_STATUS`, `SPRAYER_UNCALIBRATED`, `PLANTER_UNCALIBRATED`, `TYRES_UNCALIBRATED` notices with enabling tool `calibrate_equipment` (`observe-alerts.ts` 4429–4434); `expectedPhDelta`/`workingWidthM` in the `apply_lime` result.
- **Ledger/NAV settlement.** Genuine sprayer breach posts a balanced `crop_protection`/`cash` waste entry; no spreader-specific charge exists or is needed.
- **Exact source symbols.** `src/farmbench/engine/calibration.ts#CALIBRATION_KINDS`, `#CALIBRATION_INTERVAL_DAYS`; `src/farmbench/engine/machinery-system.ts#applyCalibrationConsequences`; `src/farmbench/tools/registry-work-order-lime.ts#createLimeWorkOrder` (201–268); `src/farmbench/tools/registry/machinery-logistics.ts#calibrateToolEntry`.
- **Evidence class.** source-verified.

## Findings / resolved

- No open finding in this stage. The only spreader-adjacent limitation (no per-pass hopper cap) is Stage 6 / LIME-01.

Back to the [pack index](README.md).
