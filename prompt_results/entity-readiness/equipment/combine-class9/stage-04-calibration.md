# Stage 4 - Settings and calibration

Verdict: **Fully functional** (source-verified).

## Claim under test

Best is a combine calibrated to clear the 2% base rotor loss with concave 4-20 mm, fan 600-1200 rpm
and speed <= 8 kph; worst is an out-of-window setting or stale 365-day calibration.
`COMBINE_SETTING_WINDOWS`, `combineRotorLossPct` and `crackedGrainDockPct` (cap 4%) are consumed by
`applyCombineLoss`; `calibrate_equipment` clears the base loss; a too-fast pass lowers graded
bushels.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Windows | `src/farmbench/engine/machinery.ts#COMBINE_SETTING_WINDOWS` (1778-1785) |
| Rotor loss | `#COMBINE_ROTOR_LOSS_BASE_PCT` (1787) = 2; `#combineRotorLossPct` (1799-1826), cap 12% |
| Cracked dock | `#crackedGrainDockPct` (1828-1853), cap 4% |
| Settlement consumer | `src/farmbench/engine/machinery-system.ts` 674; `#applyCombineLoss` (1521+) |
| Calibration 365 days | `src/farmbench/engine/calibration.ts#CALIBRATION_INTERVAL_DAYS` (84-100), `combine: 365` |
| Calibration clears base loss | `applyCalibrationConsequences` combine branch |
| Too-fast lowers graded bushels | loss/dock applied to the harvested quantity at settlement |

## Notes

Settings are persisted machine state; the penalties are bounded and additive, so no caller can set a loss beyond 12% rotor or 4% dockage.
