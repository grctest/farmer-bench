# Gate 5 — Persistent

Wear, service/fuel debt, asset condition/failure flags, crop damage and liabilities survive ticks, phases and crop years.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action | Upkeep and repair tools read persisted clocks, not session memory | `src/farmbench/engine/machinery-system.ts#runScheduledMaintenance` |
| Registration/availability | Grounding threshold persists until repaired | `src/farmbench/engine/machinery.ts#machineGrounded` |
| Handler | Night pass re-derives grounding from persisted condition | `src/farmbench/engine/machinery-system.ts#createMachinerySystem` |
| Engine mutation | Cold exposure loss persists as condition debit | `src/farmbench/engine/machinery.ts#machineColdExposureLossPct` |
| Scheduler/Night caller | Scheduler carries work-order and machine state across ticks | `src/farmbench/engine/scheduler/work-orders.ts#completeWorkOrder` |
| Persisted state | Idempotency stamps prevent double gain/loss on replay | `src/farmbench/engine/infrastructure-assets.ts#applyInfrastructureConstruction` |
| Observation/alert | Overdue-service and failure flags re-surface each observation | `src/farmbench/engine/machinery.ts#machineServiceOverdue` |
| Recovery | Lay-up is year-scoped without wiping debt | `src/farmbench/engine/machinery-system.ts#applyMachineLayUp` |
| Buyer/disposal | Resale history and condition persist to quotes | `src/farmbench/engine/machinery.ts#auctionSettlement` |
| Ledger/NAV settlement | Ledger/NAV survive snapshots, replay and year rollover | `src/farmbench/engine/scoring.ts#scoreFarmRun` |

Verdict: Pass
Evidence class: source-verified
