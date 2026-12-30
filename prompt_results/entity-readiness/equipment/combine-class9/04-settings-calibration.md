# 04 — Settings and calibration (best and worst)

## Scope

Combine setting windows, rotor loss, cracked-grain dockage, calibration
interval, and whether the 365-day clock clears the 2% base loss at settlement.

## Evidence matrix

| Gate | Detail | Source | Evidence |
|---|---|---|---|
| Windows | `COMBINE_SETTING_WINDOWS = {4,20 mm concave; 600,1200 rpm fan; max 8 kph}` | `engine/machinery.ts#COMBINE_SETTING_WINDOWS` | source-verified |
| Rotor helper | `combineRotorLossPct` starts at 2%, +1 pt per out-of-window concave/fan, +1.5 pt per kph over 8, capped at 12% | `engine/machinery.ts#combineRotorLossPct` | source-verified |
| Dockage helper | `crackedGrainDockPct` adds 0.5 pt for concave<6, concave<3, rotor>1100 and a combo, capped at 4% | `engine/machinery.ts#crackedGrainDockPct` | source-verified |
| Loss settlement helper | `applyCombineLoss` computes `rawLoss`, subtracts the 2% base when calibrated, applies `crackedGrainDockPct`, writes quantity/value on `L-<orderId>` and stamps `combineLossApplied` | `engine/machinery-system.ts#applyCombineLoss` | source-verified |
| **Live settlement** | `applyHarvestCompletion` computes its own loss with `combineLossFromSettings` (7 kph threshold, cracked capped at 50%, dockage = price×cracked×0.5), stamps `combineLossApplied: true`; `applyCombineLoss` then skips it | `engine/crop-completion-harvest.ts#applyHarvestCompletion`, `engine/harvest.ts#combineLossFromSettings` | source-verified (C9-05) |
| Calibration kinds | `CALIBRATION_KINDS` includes `combine`; interval 365 days, worker hours 2 | `engine/calibration.ts` | source-verified |
| Calibration clearing | `calibrate_equipment` stamps `calibrationDays['combine'] = dayOrdinal(...)`; `calibrationOverdue('combine', …)` is false until 365 days; harvest uses `baseRotorLossPct = 2` iff overdue | `tools/registry/machinery-logistics.ts#calibrateToolEntry`, `engine/crop-completion-harvest.ts` | source-verified |
| Delivery stamp | `deliveredCalibrationDays` stamps `combine` for any `harvest` capability at purchase/lease | `tools/registry/machinery.ts#deliveredCalibrationDays` | source-verified |
| Configure bounds | `configure_machine` bounds are wider (0–30 mm, 400–1500 rpm, 2–12 kph); out-of-window settings are allowed but priced | `tools/registry/machinery-configure.ts` | source-verified |
| Fast pass | Live formula loses yield for speed > 7 kph; `harvestToInventory` reduces quantity and value (`COMBINE_SETTINGS_LOSS` notice) | `engine/harvest.ts#combineLossFromSettings` | source-verified |

## Findings

- **C9-05 (Medium):** two divergent combine-loss authorities; the published
  `COMBINE_SETTING_WINDOWS`/`combineRotorLossPct`/`crackedGrainDockPct` helpers
  are not the live harvest settlement path.
- **C9-13 (Low):** the `COMBINE_SETTINGS_LOSS` notice does not name
  `configure_machine`.
- Out-of-window settings are permitted by the configure schema (wide envelope)
  and only priced at settlement; there is no hard refusal of a 7.5 kph pass
  even though the published window is ≤8 kph.

## Status

- Calibration interval/clearance and base-loss restoration: **source-verified**.
- Published setting-window consumption at settlement: **partial** (C9-05).
- Runtime: not probed.
