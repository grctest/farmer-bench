# Gate 4 — Propagating (planters and seeding)

Failure reaches tractor, seed supply, field zones, stand, later operations, workers, contractors and shared capacity through real callers.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action | Planter plus tractor bound to one planting order; either stops it | `src/farmbench/tools/registry/machinery-configure.ts#configureMachineToolEntry` attachment stamp |
| Registration/availability | Working-machine resolution gates which unit an order consumes | `src/farmbench/engine/machinery-system.ts#workingMachineId` (local) |
| Handler | Weight/option uplift propagates implement choice to fuel/compaction | `src/farmbench/engine/machinery.ts#machineWeightFuelUpliftPct`, `src/farmbench/engine/crop-operations.ts#machinePhysicsForOrder` |
| Engine mutation | Planting settlement writes field compaction and stand effects | `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` |
| Scheduler/Night caller | Orders advance/complete; carry-over auto-resumes paused planting | `src/farmbench/engine/scheduler/work-orders.ts#advanceWorkOrder`, `#completeWorkOrder`, `src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision` |
| Persisted state | Contaminated lot identity rides the seed lot into storage/sale | `src/farmbench/engine/state/foundation-seams.ts#SeedLotContaminationKind`, `src/farmbench/engine/crop-completion.ts#seedLotExitGate` |
| Observation/alert | Qualification gates operators for the operation | `src/farmbench/engine/scheduler/index.ts#operatorQualifiedForOperation` |
| Recovery action | Custom hire replaces lost planting capacity inside window | `src/farmbench/engine/shop.ts#quoteCustomHireReplacement`, `src/farmbench/engine/scheduler/work-orders.ts#customHireWindowAvailable` |
| Buyer/disposal gate | Cross-field resistance uplift shows shared-pass coupling pattern | `src/farmbench/engine/application-constraints.ts#crossFieldResistanceUplift`, `#resistanceStampAfterPass` |
| Ledger/NAV settlement | Seed, fuel, repair, labor post to ledger/NAV | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#computeNav` |

Verdict: Holds.
Evidence class: source-verified.
