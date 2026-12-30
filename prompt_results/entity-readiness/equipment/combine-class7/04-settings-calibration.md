# 04 — Settings and calibration: best and worst

**Stage verdict: Partially functional (source-verified).** Calibration, the
2% stale-calibration base loss and the speed penalty are live and visible in the
graded lot, but the prompt's window authority
(`COMBINE_SETTING_WINDOWS` / `combineRotorLossPct` / `crackedGrainDockPct` /
`applyCombineLoss`) is **not** the formula that prices graded bushels.

## Evidence matrix

| Gate | Finding | Evidence | Class |
|---|---|---|---|
| Live loss authority | `crop-completion-harvest.ts` calls `combineLossFromSettings({...machine.combineSettings, ...effectData, lodgingPct})`, adds `COMBINE_ROTOR_LOSS_BASE_PCT` when `calibrationOverdue('combine')`, caps at 25%, sets `combineLossApplied: true` | `engine/crop-completion-harvest.ts` (~1060–1160, ~1510); `engine/harvest.ts#combineLossFromSettings` | source-verified |
| Prompt-named authority | `COMBINE_SETTING_WINDOWS` (4–20 mm, 600–1200 rpm, ≤8 kph), `combineRotorLossPct` (+1/+1 per out-of-window, +1.5pt/kph over 8, cap 12%), `crackedGrainDockPct` (cap 4%) feed **only** `applyCombineLoss` in `machinery-system.ts` | `engine/machinery.ts#COMBINE_SETTING_WINDOWS`, `#combineRotorLossPct`, `#crackedGrainDockPct`; `engine/machinery-system.ts#applyCombineLoss` | source-verified |
| Shadowing | completion stamps `combineLossApplied: true`; `applyCombineLoss` skips `hasCombineLossApplied(lot)`, so it is a no-op for every real harvest lot | `engine/harvest.ts#hasCombineLossApplied`; `engine/machinery-system.ts#applyCombineLoss` | source-verified |
| Window not enforced | a 12 kph pass is accepted (bounds are 2–12) and charged under the live formula (`(speed−7)×0.9 + (speed−10)×1.2` = 6.9%), not the documented `(speed−8)×1.5` | `engine/harvest.ts#combineLossFromSettings`; `tools/registry-work-order-harvest.ts#parseHarvestSettingFields` | source-verified |
| Out-of-window accepted | `combineSettingsInBounds` admits concave 0–30, fan 400–1500, speed 2–12; out-of-window is priced, not refused | `engine/harvest.ts#combineSettingsInBounds` | source-verified |
| Calibration interval | `CALIBRATION_KINDS` includes `combine`; `CALIBRATION_INTERVAL_DAYS.combine = 365` | `engine/calibration.ts#CALIBRATION_KINDS`, `#CALIBRATION_INTERVAL_DAYS` | source-verified |
| Calibrate tool | `calibrate_equipment` requires catalog-applicable kind; stamps `calibrationDays[kind]` = dayOrdinal; 2 worker-hours for combine; refused when laid up or freezing | `tools/registry/machinery-logistics.ts` `calibrate_equipment` | source-verified |
| Clearing base loss | calibrated (not overdue) → `baseRotorLossPct = 0`; stale (null or ≥365 days old) → `baseRotorLossPct = 2` | `engine/crop-completion-harvest.ts`; `engine/calibration.ts#calibrationOverdue` | source-verified |
| Cracked grain | live formula: concave <3 adds 0.04/mm; rotor >1100 adds 0.02/100 rpm; capped at 0.5; converts to dockage via `price × cracked × 0.5` | `engine/harvest.ts#combineLossFromSettings` | source-verified |
| Observable | `get_machinery_status` publishes `combineSettings` and calibration rows/due/overdue; `COMBINE_UNCALIBRATED` alert names `calibrate_equipment` | `tools/registry/machinery.ts`; `engine/machinery-system.ts#applyCombineLoss` | source-verified |
| Test pin | `tests/unit/entity-readiness/equipment-combine-class7.test.ts` asserts in-window calibrated = 0 loss, stale = 2%, 12 kph loses bushels | committed test (not executed) | committed-artifact |

## Trace

| Layer | Detail |
|---|---|
| Public tool | `calibrate_equipment` (`domain: machinery`, action `calibrate`, phase `M/A/E`); per-order settings through `harvest_field` / `start_work_order` |
| Registration | `tools/registry/machinery-logistics.ts#calibrateToolEntry` (order 69); settings parsed in `registry-work-order-harvest.ts#parseHarvestSettingFields` |
| Schema | `calibrate_equipment` schema keys include `kind`, `machineId`, `workerId` (fallback table); harvest setting fields accepted by alias |
| Handler | `calibrate_equipment` → stamps `machine.calibrationDays[kind]`, charges owner/worker hours; harvest parse stores settings on `effectData` |
| Engine mutation | `crop-completion-harvest.ts` reduces `quantity` by `rotorLossPct` and per-bu value by dockage, stamps `combineLossApplied: true` |
| Scheduler / Night | Night `applyCombineLoss` is the shadowed writer; `createMachinerySystem` also runs `applyCalibrationConsequences` (spray/plant/irrigate branches; combine branch is notice only) |
| Persisted state | `machine.calibrationDays`, `machine.combineSettings`, lot `combineLossApplied`, `harvestReport.rotorLossPct`, `crackedGrainPct`, `dockageCentsPerBu` |
| Observation | `get_machinery_status` (calibration rows, combineSettings); lot `harvestReport`; `COMBINE_SETTINGS_LOSS` notice |
| Ledger / NAV | loss reduces graded quantity and lot `valueCents` → inventory NAV |
| Invariants | combine settings bounded (0–30 mm, 400–1500 rpm, 2–12 kph) in `invariants-foundation.ts`; `harvestReport` numeric checks |

## Findings touched

- **CC7-02 (High)** — two combine-loss authorities; the documented window is not the live settlement rule and `applyCombineLoss` is dead after the completion stamp.
- **CC7-01 (High)** — calibration and loss land on a lot whose NAV basis is the appraised, not anchor, value (context only).

## Runtime

Not probed. `tests/unit/entity-readiness/equipment-combine-class7.test.ts` is
committed evidence of the live path but was not run in this pass.

