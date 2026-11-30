# Gate 6 — Observable and actionable (loaders/attachments)

Attachment, fuel/service, breakdown, construct-defect, storm, crop-damage and safety alerts disclose cause, severity, ids, deadline and enabling tool before loss; misuse/overload alerts are the gap.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | `get_machinery_status`, `get_upkeep`, `get_infrastructure_status`, `get_drainage_status` read the same persisted seams | `src/farmbench/tools/registry/infrastructure.ts#infrastructureToolEntries` |
| Registration/availability predicate | Alerts fire from persisted clocks/flags, not from caller labels | `src/farmbench/engine/machinery.ts#machineServiceOverdue`, `#machineGrounded` |
| Handler | Observation builder assembles cause/severity/ids/deadline/`enablingTool` | `src/farmbench/engine/observe.ts#buildObservation` |
| Engine mutation | N/A (read path); mutations that alerts describe are Gates 2-3 writers | `src/farmbench/engine/machinery.ts#applyMachineWear` |
| Scheduler/Night caller | Alerts evaluated on tick/Night before orders bind, so a grounded/stranded loader is visible before the window is missed | `src/farmbench/engine/machinery-system.ts#createMachinerySystem` |
| Persisted state | Condition, hours-until-service, fuel reserve, `outOfService`, asset condition/defect flags | `src/farmbench/engine/machinery.ts#machineHoursUntilService`, `#FUEL_TANK_RESERVE_L` |
| Observation/alert | Service/fuel/grounded/breakdown/cold-start alerts; configure refusal with reason; infrastructure/drainage status | `src/farmbench/engine/machinery.ts#coldStartFailureRisk`, `#checkMachineConfigure` |
| Recovery action | Each alert names its enabling tool (service, refuel, repair, reconfigure, inspect/repair) | `src/farmbench/engine/observe.ts#buildObservation` (`enablingTool`) |
| Buyer/disposal gate | Pre-sale quotes surface condition so the loss is visible before disposal | `src/farmbench/engine/machinery.ts#machineSaleQuoteCents` |
| Ledger/NAV settlement | Alert-driven recovery costs settle through the same ledger the alert predicts | `src/farmbench/engine/ledger.ts#postLedgerEntry` |

MISSING — wrong-attachment/misuse/overload alert (intra-group mis-binding passes silently at normal wear); MISSING — defect-cause attribution for a bad grade (observable as low condition, not as cause). Recorded as F-L1/F-L6.

Verdict: **Partially functional**

Evidence class: source-verified
