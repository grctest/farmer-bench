# Gate 1 - Triggerable and reachable

| Trace field | Evidence |
|---|---|
| Public tool/action and schema | `start_work_order` / `create_operation_work_order` (construct), `configure_machine` (attachment), `activate_work_order`, `refuel`, `repair_machine`, `calibrate_equipment`, `buy_machine`, `inspect_infrastructure_asset`, `repair_infrastructure_asset` |
| Registration/availability predicate | machinery/operations domains; `machineCapabilityVerdict` (`construct` capability, attachment, loader safety, operator training) |
| Handler | `tools/registry-work-orders.ts#createOperationWorkOrder`; `machinery-configure.ts#configureMachineToolEntry` |
| Engine mutation | `infrastructure-assets.ts#applyStructureConstruction`, `#applyInfrastructureConstruction`; `machinery.ts#applyMachineWear` |
| Scheduler/Night caller | `scheduler/index.ts#createSchedulerSystem`; `infrastructure-assets.ts#advanceInfrastructureNight` |
| Persisted state | infrastructure asset condition/due day, structure condition, loader condition/hours/fuel, attachment stamps, work-order effect data |
| Observation/alert | `get_infrastructure_status`, `get_drainage_status`, `get_machinery_status`, construct-defect and storm notices |
| Recovery action | reconfigure, refuel/service, repair, rework construct, inspect/repair |
| Buyer/disposal gate | structure/infrastructure resale; loader auction |
| Ledger/NAV settlement | construct cost, repair, fuel; registered infrastructure NAV |
| Exact source symbol | `scheduler/machine-capability.ts#machineCapabilityVerdict`; `infrastructure-assets.ts#applyInfrastructureConstruction` |
| Evidence class | source-verified |

**Verdict: PASS** after buying the loader and an attachment.
