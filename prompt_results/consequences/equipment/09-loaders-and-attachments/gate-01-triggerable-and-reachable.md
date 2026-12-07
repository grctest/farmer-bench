# Gate 1 — Triggerable and reachable

Verdict: **Pass (core), partial on defect/fire/spill.**

| Path | Public action | Handler / symbol | Evidence |
|---|---|---|---|
| Construct work order | `start_work_order`/`activate_work_order` | `createOperationWorkOrder` (`tools/registry-work-orders.ts`) | source-verified (symbol) |
| Attachment compatibility | configure/construct | `constructAttachmentGate` (`engine/application-constraints.ts:2021`), `suitableConstructTasks` (`catalog/equipment.ts`) | source-verified |
| Overload wear | construct at load | `loaderOverloadWearUpliftPct` (`:2063`) | source-verified |
| Tip hazard | construct at load | `loaderTipHazardPct` (`:2081`) | source-verified |
| Operator safety | construct | `loaderOperatorSafetyGate` (`engine/labor.ts:650`) | source-verified |
| Register/inspect/repair asset | `register_infrastructure_asset`, `inspect_infrastructure_asset`, `repair_infrastructure_asset` | `tools/registry/infrastructure.ts:117`, `:207`, `:247` | source-verified |
| Drainage | `get_drainage_status`, `repair_tile` | `:878`, `:966` | source-verified |

Fire/spill seams (`rollMachineFireIgnition`, `settleMachineSpills`, `recordMachineSpill`, `cleanMachineSpill`) exist as symbols but were not traced end-to-end (not re-probed).
