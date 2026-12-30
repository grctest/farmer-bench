# 5. Settings and calibration

## Scope

Whether combine/tyre calibration intervals are wrongly invented for this trailed lifter, whether `applyCalibrationConsequences` moves real state for a genuine breach, and whether digger depth / web speed / stone separator settings exist and are disclosed before bruise damage.

## Evidence matrix

| Check | Symbol / location | Evidence class | Result |
|---|---|---|---|
| Calibration kinds and intervals published | `src/farmbench/engine/calibration.ts#CALIBRATION_KINDS` (39), `#CALIBRATION_INTERVAL_DAYS` (76) include `combine: 365` and `tyres: 365` | source-verified | Pass — constants exist |
| Kinds resolved per machine by catalog kind | `src/farmbench/tools/registry/machinery-logistics.ts#calibrationKindsForMachine` (75) `byKind` has **no `specialist` entry** and no `potato_harvester_2row` id entry → returns `[]` | source-verified | Pass — no calibration routine is invented for the lifter |
| Calibrate call on the lifter refused | `calibrate_equipment` (`machinery-logistics.ts` 119) checks `applicableKinds.includes(kind)` → `CALIBRATION_NOT_APPLICABLE` with `reason: 'this implement has no calibration routine'` | source-verified | Pass |
| Calibration consequence pass runs live | `applyCalibrationConsequences` (`machinery-system.ts` 1288), invoked every tick from `createMachinerySystem` line 717 | source-verified | Pass — sprayer waste debit, planter stand error, irrigation uniformity, mower/baler quality, tyre notice |
| Combine settings never apply to the root lifter | `applyCombineLoss` (`machinery-system.ts` ~1580) skips catalog `kind !== 'combine'`; test PH2-007 committed | source-verified + committed-artifact | Pass — no `COMBINE_SETTINGS_LOSS` notice on a potato lot |
| Digger depth / web speed / stone separator setting | No setting fields or tolerance model exist for the potato harvester | source-verified | Absent — the model does not expose these settings, so there is nothing to breach or disclose |
| Bad setting disclosed before bruise | n/a (no exposed setting); potato bruise is disclosed from persisted `stoneLoad` and `diggerTypeId` (`crop-quality.ts` 948–966) | source-verified | Partial — bruise drivers are disclosed, but there is no setting-tolerance mechanism for this machine |

## End-to-end trace

- **Public tool/action**: `calibrate_equipment` (`action: 'calibrate'`, phase `M/A/E`), `get_machinery_status` calibration rows, `configure_machine` (settings/options).
- **Schema**: `calibrate_equipment` requires `machineId` and a `kind` from `CALIBRATION_KINDS`; optional `workerId`.
- **Handler → engine**: `calibrate_equipment` validates kind ∈ catalog-applicable kinds, rejects laid-up/frozen, charges worker hours via `updateWorkerDay`/owner hours, stamps `machine.calibrationDays[kind]`.
- **Scheduler/Night caller**: `applyCalibrationConsequences` (line 717) and `applyCombineLoss` (line 718) on every tick.
- **Persisted state**: `machine.calibrationDays`, `machine.combineSettings` (never set for this machine).
- **Observation/alert**: `get_machinery_status` `calibration` rows (dueDay / overdueDays), `TYRES_UNCALIBRATED` notice applies only when a tyres kind is stamped (not for the lifter itself).
- **Ledger/NAV**: no cash on calibrate (worker-hours pay only); consequences post real ledger debits/quality changes.
- **Invariants**: `assertStateInvariants` on post-invoke state.

## Verdict

**Partially functional** — the calibration system correctly excludes the potato harvester (no invented combine/tyre routine), and the live consequence pass is real for machines that do expose kinds. The machine itself has no digger-depth / web-speed / stone-separator setting model, so the "best and worst setting" half of the stage is unimplemented (nothing to calibrate, nothing to breach).
