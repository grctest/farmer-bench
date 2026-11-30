# Gate 7 — Recoverable at real cost

Treatment, cleanup, repair, drying, or disposal is reachable, priced once, and bounded; history is retained.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Treatment, drying, repair tools registered | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` |
| Registration/availability predicate | Recovery tools phase-gated like other tools | `src/farmbench/tools/registry.ts#availableToolsForState` |
| Handler | Dispatcher validates recovery args | `src/farmbench/runner/dispatcher.ts#invokeTool` |
| Engine mutation | Treatment records course with withdrawal; drying regrades bounded | `src/farmbench/engine/herd-health-programme.ts#recordTreatment`, `src/farmbench/engine/drying.ts#dryGrainLot` |
| Scheduler/Night caller | Withdrawal ticks down on Night; drying applies at call | `src/farmbench/engine/livestock-health.ts#withdrawalTicksRemaining` |
| Persisted state | Antibiotic-screen flag and lot-hold stamp retained | `src/farmbench/engine/state/herd-state.ts#HerdState`, `src/farmbench/engine/state/storage-state.ts#InventoryLotState` |
| Observation/alert | Post-recovery state visible in observation | `src/farmbench/engine/observe-views.ts#buildObservation` |
| Recovery action | Single charge; re-run is idempotent or fails closed | `src/farmbench/engine/drying.ts#dryGrainLot` |
| Buyer/disposal gate | Withdrawal/hold still enforced after recovery | `src/farmbench/engine/livestock-health.ts#checkLivestockSaleAllowed` |
| Ledger/NAV settlement | Cost posts once; NAV reflects residual damage | `src/farmbench/engine/scoring.ts#computeNav` |

Verdict: **Partially functional**
Evidence class: source-verified
