# Stage 5 — Settings and calibration: best and worst

**Stage verdict: Partially functional.** Evidence: **source-verified**. No runtime probe.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `calibrate_equipment`, `configure_machine` provider-visible with catalog-applicable `kind` |
| Reachable | PASS | `calibrateToolEntry` refuses a missing/inapplicable kind with a disclosed reason |
| Executed | PASS | `applyCalibrationConsequences` runs on the night tick for worked orders |
| Effective | PARTIAL | genuine sprayer/planter/tillage consequences move state; no digger/web/separator routine is exposed, and a `combine` clock is stamped on the lifter but has no effect |
| Observable and recoverable | PASS | `calibrationDays` published; `SPRAYER_UNCALIBRATED` etc. notices with enabling tools |
| Settled and durable | PASS | calibration days persisted; post-call invariants |
| Repeatable and economical | NOT VERIFIED | no fixed-seed run |

## Complete trace

- **Public tool/action + schema:** `calibrate_equipment { machineId, kind }` (`tools/registry/machinery-logistics.ts#calibrateToolEntry`); `configure_machine` persists attachment/header. `CALIBRATION_KINDS` = planter, sprayer, combine, tyres, cultivator_depth, irrigation, tmr_mixer, thermostat, milking_parlor, mower, baler, mulcher. `CALIBRATION_INTERVAL_DAYS` includes `combine: 365` and `tyres: 365`.
- **Registration/availability:** registry + `availableToolsForState`; `calibrateToolEntry` requires a catalog-applicable kind (no condition/NAV write without one).
- **Handler/engine mutation:** `applyCalibrationConsequences` computes `overdue(kind)` via `calibrationOverdue`; overdue sprayer writes `overapplyPct`/`overlapPct` and posts a waste ledger line; overdue planter folds seed error into the stand; tillage/tyre uplift applies without a stamp.
- **Scheduler/Night caller:** `createMachinerySystem` night pass calls `applyCalibrationConsequences`; `applyCombineLoss` is a separate Night pass.
- **Persisted state/invariants:** `machine.calibrationDays`, efficacy stamps on orders; post-call invariants.
- **Observation/alert:** `get_machinery_status#calibrationDays`, `combineSettings`; notices with enabling tools.
- **Ledger/NAV:** sprayer waste posts `crop_protection` debit/`cash` credit; no NAV mint.
- **Symbols:** `engine/calibration.ts#CALIBRATION_KINDS`, `#CALIBRATION_INTERVAL_DAYS`, `#calibrationDue`; `engine/machinery-system.ts#applyCalibrationConsequences`, `#applyCombineLoss`, `#isCatalogCombine`; `tools/registry/machinery.ts#deliveredCalibrationDays`.

## Entity-specific checks

- A harvester is not a planter or sprayer: no `harvest`/`potato` calibration kind exists, so no invented digger routine is charged. `combine: 365` and `tyres: 365` exist, but `applyCombineLoss` skips catalog `kind !== 'combine'`, so the trailed lifter (kind `specialist`) never takes rotor/dockage loss.
- Digger depth, web speed and stone separator are **not exposed** as calibration kinds/settings; accordingly there is no tolerance breach to book. This is appropriate for this lifter, but see PH-COMBINE-CALIB-STAMP: a `combine` clock is nonetheless stamped on it at purchase.
- `applyCalibrationConsequences` does move real state for a genuine sprayer/planter/tillage breach (waste postings, stand error), demonstrating the clock is not advisory-only where the model exposes it.

## Findings

[PH-COMBINE-CALIB-STAMP](findings-and-fixes.md) (Low). Back to the [index](README.md).
