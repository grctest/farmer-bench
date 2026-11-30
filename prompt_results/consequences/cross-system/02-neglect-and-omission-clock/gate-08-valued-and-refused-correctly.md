# Gate 8 — Valued and refused correctly

Degraded milk, carcass, grain, or machine value is consumed identically at spot, elevator, direct, processing, and donation outlets.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | All outlet sale tools registered | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` |
| Registration/availability predicate | No outlet bypasses grade truth | `src/farmbench/tools/registry.ts#availableToolsForState` |
| Handler | Sale handlers call shared gates | `src/farmbench/runner/dispatcher.ts#invokeTool` |
| Engine mutation | Milk grade and carcass grade derived from persisted state | `src/farmbench/engine/dairy-operations.ts#milkGrade` |
| Scheduler/Night caller | No Night override of outlet gates | `src/farmbench/engine/tick.ts#runTick` |
| Persisted state | Grade, withdrawal, quarantine on herd and lot | `src/farmbench/engine/state/herd-state.ts#HerdState` |
| Observation/alert | Pre-sale views warn of refusal risk | `src/farmbench/engine/drying.ts#preSaleStorageRiskView` |
| Recovery action | Re-test and drying update shared fields | `src/farmbench/engine/drying.ts#dryGrainLot` |
| Buyer/disposal gate | Livestock gate and consumption block at every outlet | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`, `src/farmbench/engine/food-safety.ts#lotConsumptionBlock` |
| Ledger/NAV settlement | Refused sale posts nothing; NAV keeps only real value | `src/farmbench/engine/scoring.ts#computeNav` |

Verdict: **Partially functional**
Evidence class: source-verified
