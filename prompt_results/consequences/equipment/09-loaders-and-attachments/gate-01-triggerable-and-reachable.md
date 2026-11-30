# Gate 1 — Triggerable and reachable

Every misuse, overload, fuel, structural, safety and defect case is reachable by public tool or Night path for all four ids, except attachment-suitability and overload triggers which exist only as unwired helpers.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action | `configure_machine` binds attachments; `createOperationWorkOrder` starts construct | `src/farmbench/tools/registry/machinery-configure.ts#configureMachineToolEntry` |
| Registration/availability | Configure entry registered; availability via capability check | `src/farmbench/engine/machinery.ts#checkMachineConfigure` |
| Handler | Configure handler stamps attachment and validates capability | `src/farmbench/tools/registry/machinery-configure.ts#configureMachineToolEntry` |
| Engine mutation | Wrong-capability binding refused with `IMPLEMENT_INCOMPATIBLE` | `src/farmbench/engine/machinery.ts#checkMachineConfigure` |
| Scheduler/Night caller | Construct orders advance and complete through scheduler | `src/farmbench/engine/scheduler/work-orders.ts#advanceWorkOrder` |
| Persisted state | `lastConstructWorkOrderId` / `lastConstructMachineId` idempotency stamps | `src/farmbench/engine/infrastructure-assets.ts#applyStructureConstruction` |
| Observation/alert | Misconfiguration refusal names `configure_machine` as enabling tool | `src/farmbench/engine/machinery.ts#checkMachineConfigure` |
| Recovery | Reconfigure with correct attachment; refuel/service via maintenance | `src/farmbench/engine/machinery-system.ts#runScheduledMaintenance` |
| Buyer/disposal | Grounded/broken machines gated from work, quoted for repair | `src/farmbench/engine/machinery.ts#machineGrounded` |
| Ledger/NAV settlement | Fuel, wear and repair post once under replay | `src/farmbench/engine/ledger.ts#postLedgerEntry` |

MISSING — live caller for `src/farmbench/engine/application-constraints.ts#constructAttachmentGate`
(`WRONG_ATTACHMENT` / `LOADER_OVERLOAD`): suitable-task table
`#ATTACHMENT_CONSTRUCT_SUITABILITY` and catalog `ratedLoadT` / `suitableConstructTasks`
exist, but no configure or work-order caller invokes the gate, so forks-for-grading and
overload bookings are not refused or priced at trigger time.

MISSING — live caller for `src/farmbench/engine/application-constraints.ts#loaderOverloadWearUpliftPct`,
`#loaderTipHazardPct` and `src/farmbench/engine/labor.ts#loaderOperatorSafetyGate`.

Verdict: Partial
Evidence class: source-verified (live paths) + source-verified absence (unwired gates)
