# Gate 6 — Observable and actionable

Machinery, upkeep, tank, health and work alerts disclose cause, severity, ids, deadline and enabling tool in time to act.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action | Status tools surface machine and herd state | `src/farmbench/tools/registry/machinery-logistics.ts#calibrateToolEntry` |
| Registration/availability | Calibration consequences observed before settlement | `src/farmbench/engine/machinery-system.ts#applyCalibrationConsequences` |
| Handler | Tank observation reports temperature/dump/cooling | `src/farmbench/engine/dairy-operations.ts#bulkTankObservation` |
| Engine mutation | Dump notice names the spoiled share and disposal | `src/farmbench/engine/dairy-operations.ts#tankDumpNotice` |
| Scheduler/Night caller | Night observations rebuilt after every tick | `src/farmbench/engine/observe.ts#buildObservation` |
| Persisted state | Alerts keyed to herd/machine ids with severity | `src/farmbench/engine/herd-work.ts#herdWorkAlerts` |
| Observation/alert | Health alerts name treatment recovery paths | `src/farmbench/engine/herd-health-programme.ts#herdHealthAlerts` |
| Recovery | Configure/calibration recovery named in refusals | `src/farmbench/engine/machinery.ts#checkMachineConfigure` |
| Buyer/disposal | Grade/discount visible before sale commitment | `src/farmbench/engine/dairy-operations.ts#milkGrade` |
| Ledger/NAV settlement | Cold-exposure and service risks disclosed with cost basis | `src/farmbench/engine/machinery.ts#machineColdExposureLossPct` |

Verdict: Pass
Evidence class: source-verified
