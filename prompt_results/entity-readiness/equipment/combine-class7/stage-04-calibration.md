# Stage 4 - Settings and calibration

Verdict: **Fully functional** (source-verified).

## Claim under test

Best is a combine calibrated to clear the 2% base rotor loss with concave 4-20 mm, fan 600-1200 rpm
and speed <= 8 kph; worst is an out-of-window setting or a stale 365-day combine calibration.
`COMBINE_SETTING_WINDOWS`, `combineRotorLossPct` (+1 pt per out-of-window setting, +1.5 pt per kph
over 8 capped at 12%) and `crackedGrainDockPct` (capped at 4%) are consumed by `applyCombineLoss` at
settlement; `calibrate_equipment` clears the base loss; a too-fast pass visibly lowers graded
bushels.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Setting windows | `src/farmbench/engine/machinery.ts#COMBINE_SETTING_WINDOWS` (1778-1785): concave 4-20, fan 600-1200, max speed 8 |
| Rotor loss | `#COMBINE_ROTOR_LOSS_BASE_PCT` (1787) = 2; `#combineRotorLossPct` (1799-1826): +1/+1, +1.5/kph, cap 12% |
| Cracked dock | `#crackedGrainDockPct` (1828-1853): cap 4% |
| Consumed at settlement | `src/farmbench/engine/machinery-system.ts` 674 (`applyCombineLoss`), `#applyCombineLoss` (1521+) | source-verified |
| Combine calibration interval 365 | `src/farmbench/engine/calibration.ts#CALIBRATION_INTERVAL_DAYS` (84-100), `combine: 365` | source-verified |
| Calibration clears base loss | `applyCalibrationConsequences` combine branch; `calibrationOverdue('combine')` | source-verified |
| Too-fast pass lowers graded bushels | loss/dock are applied to the harvested quantity at settlement | source-verified |

## Notes

The windows are bounded and the penalties are additive then capped, so a caller cannot set a loss beyond 12% rotor or 4% dock. Settings come from persisted machine `combineSettings`, not from the sale caller.
