# Stage 04 — Settings, ration and calibration — TMR mixer wagon

**Stage verdict: Fully functional (source-verified).** Prior "no mixer calibration seam" claim does not reproduce.

## Evidence matrix
| Claim | Source symbol | Label |
|---|---|---|
| `tmr_mixer` in `CALIBRATION_KINDS`, 180-day interval | `calibration.ts#CALIBRATION_KINDS:45`, `#CALIBRATION_INTERVAL_DAYS:82` (`:91`) | source-verified |
| `tmrCalibrationDebitPct` 0.1 consumed by mixing handler | `calibration.ts:349-354`; `inputs.ts:1031-1045` | source-verified |
| `configure_machine` records attachment/rate, not caller label | `machinery-configure.ts:500-535` | source-verified |
| Ration-setting error persisted (mixed-lot seam) | `inputs.ts` mixed-lot state | source-verified |

## Complete trace
- **Public tool/action:** `calibrate_equipment(kind="tmr_mixer")`, `configure_machine`, `mix_tmr`.
- **Registration/availability:** single entries; tmr_mixer kind live.
- **Handler:** calibration stamps `calibrationDays.tmr_mixer`; mix computes `mixerOverdue` and applies ration output debit.
- **Engine mutation:** overdue ration setting debits persisted mixed-lot output; notice `CALIBRATION_STATUS` emitted.
- **Scheduler/Night:** overdue evaluated at mix time against persisted ordinal.
- **Persisted state/invariants:** ration-setting debit persists on lot, not caller label.
- **Observation/alert:** `CALIBRATION_STATUS` notice; status publishes `configure`.
- **Ledger/NAV:** fuel/wear posted from state.
- **Evidence class:** source-verified.
