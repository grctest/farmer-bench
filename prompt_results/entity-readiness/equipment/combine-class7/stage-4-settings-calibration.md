# Stage 4 — Settings and calibration — Combine (used class 7) (`combine_class7`)

Gate classification: **Fully functional**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: kinds and 365-day intervals | `engine/calibration.ts#CALIBRATION_KINDS:45, #CALIBRATION_INTERVAL_DAYS:82` |
| source-verified: overdue computation | `engine/calibration.ts#calibrationOverdue:302` |
| source-verified: Night consequence applier has live caller | `engine/machinery-system.ts#applyCalibrationConsequences:931, called at :511` |
| source-verified: planter error reaches crop completion | `engine/crop-completion.ts:839-846` |
| source-verified: combine setting windows + rotor/cracked loss | `engine/machinery.ts#COMBINE_SETTING_WINDOWS:1353, #combineRotorLossPct:1374, #crackedGrainDockPct:1403; engine/machinery-system.ts#applyCombineLoss:1164` |

## Full implementation trace

**Public tool/action.** `calibrate_equipment` (`tools/registry/machinery-logistics.ts:110`), `configure_machine` (`machinery-configure.ts:31`).

**Schema/registration.** Closed `CALIBRATION_KINDS` union drives the handler; aliases admitted by the generated schema.

**Availability.** Cost/worker-hour gates and tier gates are handler-side; no caller can assert a calibration date.

**Engine mutation.** `calibrate_equipment` resets the per-kind stamp; `calibrationOverdue` treats a missing stamp as overdue. `applyCalibrationConsequences` stamps overdraft consequences on active orders and publishes named notices; `configure_machine` records the chosen implement in machine state.

**Scheduler/Night.** The consequence applier runs in the machinery tick; `regimeFuelUplift` applies overdue-debit burn uplift; planter emergence error is consumed in `crop-completion.ts:839-846`.

**Observation.** `PLANTER_UNCALIBRATED`, `TYRES_UNCALIBRATED`, `CULTIVATOR_DEPTH_UNCALIBRATED` notices map to `calibrate_equipment` in `observe-alerts.ts`.

**Ledger/NAV/invariants.** Fuel and quality debits post through the shared ledger; calibration stamps persist in `machine.calibrationDays`.

## Conclusion

Calibration clocks reset and consumed debits reach persisted fuel/quality outcomes. Fully functional.

Evidence class: source-verified (current `src/`). No dispatcher probe, no `bun test`, no live provider. Runtime success is not claimed.
