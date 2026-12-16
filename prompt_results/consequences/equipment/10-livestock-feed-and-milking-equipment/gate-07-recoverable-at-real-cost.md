# Gate 7 - Recoverable at real cost

| Trace field | Evidence |
|---|---|
| Public tool/action | `calibrate_equipment` (tmr_mixer/thermostat/milking_parlor), `repair_machine`, `service_automation`, `manage_dairy treat_mastitis/clean_spill/repair_fire`, vet/herd health work |
| Engine | `calibration.ts#CALIBRATION_WORKER_HOURS`; `dairy-operations.ts#dairyIncidentCleanupCostCents` (600c/point); `herd-health-programme.ts#runHealthDiagnostic`. |
| Recovery gain | bounded; treating mastitis posts a withdrawal that blocks milk sale until it lapses. |
| Persistence | treatment records and residual history |
| Observation | receipts |
| Buyer/disposal gate | post-treatment grade |
| Ledger/NAV | paid once (once keys) |
| Exact source symbol | `dairy-operations.ts#consumeDairyIncidentTick`; `herd-health-programme.ts#runHealthDiagnostic` |
| Evidence class | source-verified |

**Verdict: PASS.**
