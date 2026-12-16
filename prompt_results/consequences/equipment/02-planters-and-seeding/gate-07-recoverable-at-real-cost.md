# Gate 7 - Recoverable at real cost

| Trace field | Evidence |
|---|---|
| Public tool/action | `calibrate_equipment {kind:'planter'}`, `repair_machine`, `replant` (new planting order), `clean_implement` |
| Handler/engine | `calibration.ts#CALIBRATION_WORKER_HOURS.planter = 1`; `calibrateToolEntry`; `machinery.ts#applyIdempotentRepair`; replant consumes real seed and a season window. |
| Recovery gain | calibration clears the 12% seed error; replant re-opens a stand at the remaining-season GDD; neither restores the lost window for free. |
| Persistence | calibration stamp persists; the failed stand history persists. |
| Observation | notice stops after calibration. |
| Buyer/disposal gate | n/a |
| Ledger/NAV | calibration owner hours; replant seed expense. |
| Exact source symbol | `calibration.ts#calibrationOverdue`; `timing-curves.ts#replantTriggered` |
| Evidence class | source-verified |

**Verdict: PASS.** Paid, bounded, once-only.
