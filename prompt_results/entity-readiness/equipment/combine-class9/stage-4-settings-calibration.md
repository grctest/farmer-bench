# Stage 4 — Settings and calibration — Combine (class 9)

**Stage verdict: Fully functional (source-verified).** Higher capacity does not excuse an out-of-window pass.

## Evidence matrix
| Claim | Source symbol | Label |
|---|---|---|
| Concave 4–20 mm, fan 600–1200 rpm, speed ≤8 kph | `machinery.ts#COMBINE_SETTING_WINDOWS:1353` | source-verified |
| +1 pt/out-of-window; +1.5 pt/kph over 8, cap 12% | `machinery.ts#combineRotorLossPct:1374` | source-verified |
| Cracked-grain dock cap 4% | `machinery.ts#crackedGrainDockPct:1403` | source-verified |
| 365-day combine calibration clears base 2% at settlement | `calibration.ts:82,302`; `machinery-system.ts#applyCombineLoss:1205` | source-verified |

## Complete trace
- **Public tool/action:** `configure_machine` (combineSettings), `calibrate_equipment(kind="combine")`.
- **Registration/availability:** `combine` in `CALIBRATION_KINDS`, 365 d (`calibration.ts:45,82`).
- **Handler:** stamps `machine.combineSettings` / `calibrationDays.combine`.
- **Engine mutation:** `applyCombineLoss:1266-1289` subtracts base 2% when calibrated, writes `keptQty`/`keptValue` to lot once.
- **Scheduler/Night:** unconditional call at `machinery-system.ts:517`.
- **Persisted state/invariants:** `combineLossApplied` prevents double loss.
- **Observation/alert:** `COMBINE_SETTINGS_LOSS` notice quantifies loss.
- **Ledger/NAV:** graded bushels/value persisted from state.
- **Evidence class:** source-verified.
