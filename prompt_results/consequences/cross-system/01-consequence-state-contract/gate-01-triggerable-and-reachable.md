# Gate 1 — Triggerable and reachable

A public tool, work order, or Night path can create the failure; a prose scenario or unused seam does not count.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Herd chores, planting/harvest work orders, spray, sale tools registered with schemas | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` |
| Registration/availability predicate | Phase-gated availability and provider-visible subset | `src/farmbench/tools/registry.ts#availableToolsForState`, `#providerVisibleTools` |
| Handler | Dispatcher validates args and invokes tool core | `src/farmbench/runner/dispatcher.ts#invokeTool`, `#validateToolArgs` |
| Engine mutation | Care tasks recorded; work orders created and advanced | `src/farmbench/engine/care.ts#recordCareTask`, `src/farmbench/engine/scheduler/work-orders.ts#createWorkOrder` |
| Scheduler/Night caller | Scheduler loop runs orders; Night tick advances herds | `src/farmbench/engine/scheduler/index.ts#runScheduler`, `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` |
| Persisted state | Herd, field, lot, work-order records own the failure | `src/farmbench/engine/state/herd-state.ts#HerdState`, `src/farmbench/engine/state/field-state.ts#FieldState` |
| Observation/alert | Build observation surfaces state to agent | `src/farmbench/engine/observe-views.ts#buildObservation` |
| Recovery action | Treatment, drying, repair tools registered alongside | `src/farmbench/engine/herd-health-programme.ts#recordTreatment`, `src/farmbench/engine/drying.ts#dryGrainLot` |
| Buyer/disposal gate | Sale gates reachable at outlets | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` |
| Ledger/NAV settlement | Postings flow to NAV on both bases | `src/farmbench/engine/scoring.ts#computeNav`, `#forcedLiquidationNav` |

Verdict: **Partially functional**
Evidence class: source-verified
