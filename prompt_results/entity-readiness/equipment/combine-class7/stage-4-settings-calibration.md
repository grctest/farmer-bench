# Stage 4 — Settings and calibration — Combine (used class 7)

**Stage verdict: Fully functional (source-verified).** Setting windows and rotor/cracked-grain loss reach graded bushels at Night.

## Evidence matrix
| Claim | Source symbol | Label |
|---|---|---|
| Concave 4–20 mm, fan 600–1200 rpm, speed ≤8 kph | `machinery.ts#COMBINE_SETTING_WINDOWS:1353` | source-verified |
| +1 pt/out-of-window setting; +1.5 pt/kph over 8, cap 12% | `machinery.ts#combineRotorLossPct:1374` | source-verified |
| Cracked-grain dock capped 4% | `machinery.ts#crackedGrainDockPct:1403` | source-verified |
| 365-day combine calibration clears base 2%; applied at settlement | `calibration.ts#calibrationOverdue:302`; `machinery-system.ts#applyCombineLoss:1205` (`:1266-1289`) | source-verified |

## Complete trace
- **Public tool/action:** `configure_machine` (combineSettings), `calibrate_equipment(kind="combine")`.
- **Registration/availability:** `CALIBRATION_KINDS` includes `combine`, interval 365 d (`calibration.ts:45,82`); provider-visible.
- **Handler:** configure stamps `machine.combineSettings`; calibration stamps `calibrationDays.combine`.
- **Engine mutation:** `applyCombineLoss` reads persisted settings/order effectData, subtracts base 2% when calibrated, writes `keptQty`/`keptValue` on lot `L-<orderId>` with `combineLossApplied` once.
- **Scheduler/Night:** called unconditionally at `machinery-system.ts:517`.
- **Persisted state/invariants:** one loss application per lot (guard `hasCombineLossApplied`).
- **Observation/alert:** `COMBINE_SETTINGS_LOSS` notice with quantified loss.
- **Ledger/NAV:** graded bushels/value persisted; no caller price label.
- **Evidence class:** source-verified.
