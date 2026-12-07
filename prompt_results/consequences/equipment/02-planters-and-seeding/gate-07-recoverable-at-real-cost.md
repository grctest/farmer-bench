# Gate 7 — Recoverable at real cost

| Field | Value |
|---|---|
| Public tool/action | `calibrate_equipment`, `clean_implement`, `repair_machine`, `schedule_maintenance`, replant/reseed |
| Engine symbols | `[[src/farmbench/engine/machinery.ts#applyIdempotentRepair]]`, `[[src/farmbench/engine/machinery-system.ts#runScheduledMaintenance]]` |
| Ledger | `repairs`/`cash`; calibration labour hours from `CALIBRATION_WORKER_HOURS` |
| Evidence class | source-verified |

Assessment: recalibration by kind clears the debit for the next interval.
Repair is once-keyed. Same economic caveat as the tractor audit applies: Night
service heals condition to 100 at a flat quote (`machinery-system.ts:2683-2689`),
shared by all machines including planters.
