# 05 — Settings and calibration

**Verdict: Fully functional (source-verified)**

## Evidence matrix

| # | Check | Source symbol | Evidence class | Result |
|---|---|---|---|---|
| 1 | Calibration kinds are the authored set | `CALIBRATION_KINDS` (`src/farmbench/engine/calibration.ts`) | source-verified | PASS — planters/sprayer/combine/tyres/cultivator_depth/irrigation/tmr_mixer/thermostat/milking_parlor/mower/baler/mulcher; **no** roller kind |
| 2 | Intervals are the published set | `CALIBRATION_INTERVAL_DAYS` | source-verified | PASS — planter 365, sprayer 180, combine 365, tyres 365, etc. |
| 3 | A roller has no calibration routine | `calibrationKindsForMachine` (`machinery-logistics.ts`) → `byKind[entry.kind] ?? []` — no `roller` mapping | source-verified | PASS — returns `[]`; `calibrate_equipment` refuses with `CALIBRATION_NOT_APPLICABLE`, `validKinds: []`, `reason: 'this implement has no calibration routine'` |
| 4 | Buying a roller does not mint a fake calibration stamp | `deliveredCalibrationDays` (only `plant`/`spray`/`harvest` capabilities stamp a kind) | source-verified | PASS — the roller's `capabilities: ["roll"]` stamps nothing, so no phantom overdue |
| 5 | `applyCalibrationConsequences` skips a roller | `applyCalibrationConsequences` (`machinery-system.ts`) dispatches only on `spray`/`plant`/`irrigate_run`/`till` operations | source-verified | PASS — a roll order is not in any of those branches |
| 6 | Tyre / ballast configured settings are modeled where exposed | `configure_machine` (`ballastKg`), `machineWeightFuelUpliftPct` (fuel uplift), `tyrePressureKpa` in the fallback schema | source-verified | PASS — ballast is a real `configure` stamp that lifts fuel burn; the roller catalog publishes no tyre/track setting so none is invented for it |
| 7 | Configure is gated early (service / laid-up) | `checkMachineConfigure`; `configureMachineToolEntry` binding preflight | source-verified | PASS |
| 8 | Stale calibration is disclosed, not silently lost | `CALIBRATION_STATUS` notice in `createMachinerySystem`; `get_machinery_status.calibration` (`rows`, `overdueKinds`) | source-verified | PASS — for an implement with no kinds this reads an empty row set |

## Trace

- **Public tools / actions / schemas.** `calibrate_equipment` (order 69, phase `M/A/E`, generated
  schema with `machineId`/`kind`/`workerId`); `configure_machine` (order 47.5, phase `M/A/E`);
  `get_machinery_status` (phase `*`) exposes `calibrationDays` and the projected `calibration` rows.
- **Registration and availability predicate.** `machineryToolEntries` → `TOOL_REGISTRY`; phase gate
  only.
- **Handlers.** `calibrateToolEntry` (`src/farmbench/tools/registry/machinery-logistics.ts`),
  `configureMachineToolEntry` (`src/farmbench/tools/registry/machinery-configure.ts`).
- **Engine mutation.** `calibrate_equipment` writes `machine.calibrationDays[kind]` and consumes
  worker hours; `configure_machine` writes `machine.configure` (`ballastKg`, options) and
  `machine.attachmentId`.
- **Scheduler / Night caller.** `applyCalibrationConsequences` runs on the per-tick machinery pass
  (calibrated consequences for sprayer/plant/irrigation/till only); `machineWeightFuelUpliftPct`
  runs in the fuel burn path (see 06).
- **Persisted state and invariants.** `machine.calibrationDays`, `machine.configure`,
  `machine.attachmentId`; `assertStateInvariants` bounds `configure.ballastKg`.
- **Observation / alert.** `get_machinery_status` publishes `calibration` and `installOptions`;
  the `CALIBRATION_STATUS` notice is emitted each tick when a calibration seam is present.
- **Ledger / NAV settlement.** Calibration does not post cash directly (worker hours settle through
  payroll); ballast changes fuel burn → fuel ledger debit.
- **Exact source symbols.** `src/farmbench/engine/calibration.ts#CALIBRATION_KINDS`,
  `src/farmbench/engine/calibration.ts#CALIBRATION_INTERVAL_DAYS`,
  `src/farmbench/engine/machinery-system.ts#applyCalibrationConsequences`,
  `src/farmbench/tools/registry/machinery-logistics.ts#calibrateToolEntry`,
  `src/farmbench/tools/registry/machinery-configure.ts#configureMachineToolEntry`.
- **Evidence class:** `source-verified`; `tests/unit/entity-readiness/equipment-roller.test.ts`
  (R-01/R-13) asserts a roller refuses calibration with `CALIBRATION_NOT_APPLICABLE` and
  `validKinds: []` and leaves state untouched (`committed-artifact`).

## Findings raised

None for the roller. (Carried open: ROLLER-R-02 `crustingStandFactor` deprecated alias — not a
calibration item; it is tracked in `findings-and-fixes.md` and stage 10.)
