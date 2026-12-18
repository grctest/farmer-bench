# Stage 4 — Settings and calibration: best and worst

**Stage verdict: Fully functional**

Persona seed `combine-c9-audit`, ruleset `standard`, horizon 365 days. No runtime probe.

## Evidence matrix

| Claim | Source symbol | Evidence class | Status |
|---|---|---|---|
| Concave 4–20 mm, fan 600–1200 rpm, speed ≤8 kph | `machinery.ts#COMBINE_SETTING_WINDOWS` (1703) | source-verified | Confirmed |
| Base rotor loss 2% | `machinery.ts#COMBINE_ROTOR_LOSS_BASE_PCT = 2` | source-verified | Confirmed |
| +1 pt out-of-window setting; +1.5 pt/kph over 8, cap 12% | `machinery.ts#combineRotorLossPct` (1724–1749) | source-verified | Confirmed |
| Cracked-grain dock capped at 4% | `machinery.ts#crackedGrainDockPct` (1753–1768) | source-verified | Confirmed |
| `applyCombineLoss` consumes both at settlement, writes graded bushels | `machinery-system.ts#applyCombineLoss` (1520–1598) | source-verified | Confirmed |
| `calibrate_equipment` with `CALIBRATION_KINDS` / 365-day combine interval clears base loss | `calibration.ts#CALIBRATION_KINDS`, `#CALIBRATION_INTERVAL_DAYS`, `#calibrationOverdue`; `machinery-logistics.ts#calibrateToolEntry` | source-verified | Confirmed |
| Too-fast pass lowers graded bushels despite capacity | `combineRotorLossPct` speed term + `applyCombineLoss` quantity/value write | source-verified | Confirmed |
| Single-writer stamp prevents double loss | `harvest.ts#hasCombineLossApplied`, `applyCombineLoss` stamp `combineLossApplied: true` | source-verified | Confirmed |
| Calibration clock persists across year boundary | `calibrationOverdue` uses absolute ordinals (`dayOrdinal`) | source-verified | Confirmed |

## Complete trace

- **Public tool / schema.** `configure_machine` (`machinery-configure.ts:148`) accepts `cylinderConcaveMm`, `fanRpm`, `groundSpeedKph`, `rotorSpeedRpm`, `sieveOpeningMm` and writes `MachineState.combineSettings` (lines 625–659). `calibrate_equipment` (`machinery-logistics.ts:112`) requires a catalog-applicable `kind` from `CALIBRATION_KINDS`.
- **Registration / availability.** Both single registrations. Configure refuses out-of-bounds/non-finite settings (`VALIDATION_ERROR`); calibrate refuses an inapplicable kind.
- **Handler / engine mutation.** `checkMachineConfigure` does the binding; `calibrate_tool` stamps `calibrationDays['combine']` at the current absolute ordinal.
- **Scheduler / Night caller.** `machinery-system.ts#applyCombineLoss`: selects a combine catalog entry (a non-combine cutter with a calibration stamp is explicitly skipped), merges persisted `machine.combineSettings` with `order.effectData` settings, computes `combineOverdue = calibrationOverdue('combine', machine.calibrationDays?.['combine'], now)`, then `rawLoss = combineRotorLossPct(settings)` and `lossPct = overdue ? rawLoss : max(0, rawLoss − 0.02)`; `dockPct = crackedGrainDockPct(settings)`. It haircuts `lot.quantity` and `lot.valueCents`, stamps `combineLossApplied`, and emits `NOTICE-COMBINE-LOSS-*`. `applyCalibrationConsequences` also folds overdue combine into the Night fuel uplift (`calibration.ts#calibrationFuelUpliftPct`, 5%).
- **Persisted state / invariants.** `MachineState.combineSettings`, `.calibrationDays`; inventory lot `.combineLossApplied`; `invariants-foundation.ts:341–364` bounds all combine settings.
- **Observation / alert.** `get_machinery_status` publishes `combineSettings` and `calibrationDays` with a `setupHint`; the `COMBINE_SETTINGS_LOSS` notice reports the realized percentages.
- **Ledger / NAV.** Loss is a quantity/value haircut on the graded lot; no new cash posting. Calibration consumes worker hours; condition/resale writes stay on the stable basis.
- **Rejection / rollback.** Bad settings rejected at configure/order time; a failed configure returns unchanged state.

## Best / worst

- **Best:** calibrated combine, concave 4–20 mm, fan 600–1200 rpm, speed ≤8 kph → base loss cleared, `lossPct = 0`, full graded bushels.
- **Worst:** stale (>365-day) or never-calibrated combine, out-of-window settings or speed >8 kph → `lossPct` up to 12% (with +1.5 pt per kph over 8) plus cracked-grain dock (cap 4%), visibly lowering graded bushels.

## Scope note

The prior Low finding C9-CAL-SCOPE (twelve calibration kinds) does **not** affect `combine_class9`, which has an explicit `combine` kind and a 365-day interval. See [findings-and-fixes.md#C9-CAL-SCOPE](findings-and-fixes.md#c9-cal-scope--calibration-consequence-covers-twelve-kinds-only).

Back to the [pack index](README.md).
