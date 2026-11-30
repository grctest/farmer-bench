# Gate 01 — Triggerable and reachable

Deferred service, breakdown, and parts delay are all reachable through public tools, Night accrual, and persisted state.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public repair action | repair tool validates args, quotes, then mutates machine | src/farmbench/tools/registry/machinery-repair.ts#repairToolEntries |
| Tool registration | repair entries installed in live registry | src/farmbench/tools/registry.ts#TOOL_REGISTRY |
| Availability predicate | provider-visible and state-available gates | src/farmbench/tools/registry.ts#providerVisibleTools |
| Wear authority | hour/odometer wear persisted on machine | src/farmbench/engine/machinery.ts#applyMachineWear |
| Hazard authority | condition/hour/neglect hazard read by Night system | src/farmbench/engine/machinery.ts#breakdownHazard |
| Roll authority | stochastic grounding consumed by machinery system | src/farmbench/engine/machinery.ts#rollBreakdown |
| Night caller | wear plus breakdown rolled each tick | src/farmbench/engine/machinery-system.ts#createMachinerySystem |
| Scheduler gating | grounded units excluded before capacity floor | src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState |
| Debt accrual | realism Night upkeep debit capped per year | src/farmbench/engine/finance-upkeep.ts#applyUpkeepDeferredAccrual |
| Observation | service-overdue and grounded status surfaced | src/farmbench/engine/observe.ts#buildObservation |

Verdict: Pass

Evidence class: source-verified
