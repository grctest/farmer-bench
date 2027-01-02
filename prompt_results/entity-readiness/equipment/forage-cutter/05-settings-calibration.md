# Settings, calibration: best and worst.

## Scope

A mower is not a planter, sprayer or combine, so verify `CALIBRATION_KINDS`/`CALIBRATION_INTERVAL_DAYS` (planter 365, sprayer 180, combine 365, tyres 365) do not invent a bogus interval, while cutting height, conditioner and windrow width are checked where exposed. Check `applyCalibrationConsequences` changes state for a genuine tolerance breach, and that a bad setting is disclosed before acreage is cut rather than appearing only as lost forage quality.

## Evidence class and reference run

- Evidence class: **source-verified**. No runtime probe was run.
- Reference run if probed: seed `farmbench`, `standard` ruleset, canonical opening state, 365-day horizon.

## Verdict for this stage

**Partially functional (source-verified).** The calibration registry, interval table, audit tool and consequence hook exist, but the mower-specific cutting-height/conditioner/windrow settings have **no writer anywhere in `src/`**, so the mower quality debit can never change state (Finding **F-01**).

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Calibration kinds/interval table | `src/farmbench/engine/calibration.ts#CALIBRATION_KINDS` (`mower` included), `#CALIBRATION_INTERVAL_DAYS` (planter 365, sprayer 180, combine 365, tyres 365, mower 365, baler 365, mulcher 365, others 180/365) | source-verified | Matches prompt; no bogus interval invented for mower |
| Per-machine applicable kinds | `src/farmbench/tools/registry/machinery-logistics.ts#calibrationKindsForMachine` (`kind: 'mower'` → `['mower','tyres']`) | source-verified | An implement cannot carry a phantom routine |
| Audit tool path | `calibrate_equipment` (`order: 69`, schema via `fallbackInputSchema`; admits `machineId`, `kind`, `workerId`) | source-verified | Rejects unknown kind (`VALIDATION_ERROR`), inapplicable kind (`CALIBRATION_NOT_APPLICABLE`), laid-up (`MACHINE_LAID_UP`), frozen (`FROZEN_GROUND`) |
| Calibration stamps | handler writes `calibrationDays[kind] = dayOrdinal(...)`, `nextDueDay/nextDueYearIndex` | source-verified | State persists |
| Mower tolerance helpers | `#MOWER_CUTTING_HEIGHT_TARGET_MM` (70), `#MOWER_CUTTING_HEIGHT_TOLERANCE_MM` (20), `#MOWER_MAX_QUALITY_LOSS_PCT` (8), `#mowerCutQualityLossPct(settings)` | source-verified | Formula present; penalty only from `cuttingHeightMm` deviation and `conditionerEngaged === false` |
| Consequence hook | `src/farmbench/engine/machinery-system.ts#applyCalibrationConsequences` (`order.operation === 'mow_forage' && overdue('mower')`) → `mowerCutQualityLossPct(machine.mowerSettings)` lowers `windrow.qualityPct` and emits `MOWER_UNCALIBRATED` | source-verified | Hook runs after scheduler completion in the same tick (scheduler precedes machinery in `CANONICAL_SYSTEM_ORDER`) |
| **Mower settings are writable** | grep `mowerSettings` across `src/`: only `calibration.ts` declaration/type and the `machinery-system.ts` read. No tool, engine or catalog writer | source-verified | **F-01: never set** → `mowerCutQualityLossPct({})` is always 0; windrow quality never reduced |
| Delivered calibration stamp | `src/farmbench/tools/registry/machinery.ts#deliveredCalibrationDays` maps `harvest → combine`; no `mower` stamp for a new mower | source-verified | **F-03 (Low)**: new mower reads `mower` calibration overdue from day 0; `combine` stamp is not an applicable kind |
| Bad setting disclosed before cut | final notice is `MOWER_UNCALIBRATED`; there is no pre-cut setting readout because no setting can be entered | source-verified | **part of F-01** |

## Full trace

- Public tool/action: `calibrate_equipment` (`domain: machinery`, `action: calibrate`, `phase: M/A/E`), `get_machinery_status` reports `calibration.rows` / `overdueKinds`.
- Registration: `calibrateToolEntry` in `machineryToolEntries`.
- Availability: `calibrationKindsForMachine`; `workerId` gate; owner hours debited to `extendedSystems.wellbeing.workedHoursToday`.
- Handler → engine: stamps `calibrationDays`; `applyCalibrationConsequences` (Night/phase tick) reads `mowerSettings`, `calibrationOverdue('mower', …)`.
- Persisted state: `machine.calibrationDays`, `calibrationDays.mower`, `windrow.qualityPct`.
- Observation/alert: `MOWER_UNCALIBRATED` notice; `get_machinery_status` `calibration.overdueKinds`.

## Findings

- **F-01 (Medium)** — `MachineState.mowerSettings` has no writer; `calibrate_equipment` and `configure_machine` do not accept `cuttingHeightMm`/`conditionerEngaged`/`windrowWidthM`; `applyCalibrationConsequences` therefore always computes 0 loss. Fix and regressions in [findings-and-fixes.md](findings-and-fixes.md).
- **F-03 (Low)** — `deliveredCalibrationDays` stamps `combine` rather than `mower` for a new mower.

## Implementation status (2026-01-02)

**Fully functional.** F-01 is implemented: `calibrate_equipment` now accepts `cuttingHeightMm`, `conditionerEngaged` and `windrowWidthM` (mower kind only, bounded), persists `machine.mowerSettings`, and `get_machinery_status` / the `manage_forage` mow schedule disclose the setup and projected quality loss before the cut. F-03 is implemented: a delivered mower is stamped `mower`, not `combine`. Verified by the F-01 and F-03 regressions in `tests/unit/entity-readiness/equipment-forage-cutter.test.ts`.
