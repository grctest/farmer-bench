# Gate 8 — Valued and refused correctly

Every sale, processing, donation, and collateral outlet consumes the same propagated truth.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Spot, elevator, direct, specialty, processing, donation tools | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` |
| Registration/availability predicate | No outlet bypasses propagated truth | `src/farmbench/tools/registry.ts#availableToolsForState` |
| Handler | Sale handlers call shared gates | `src/farmbench/runner/dispatcher.ts#invokeTool` |
| Engine mutation | Non-bushel lots blocked on shared path | `src/farmbench/engine/elevator.ts#bushelOnlyLotBlock` |
| Scheduler/Night caller | No Night override of outlet gates | `src/farmbench/engine/tick.ts#runTick` |
| Persisted state | Grade, hold, withdrawal, quarantine on herd and lot | `src/farmbench/engine/state/storage-state.ts#InventoryLotState` |
| Observation/alert | Pre-sale risk view warns of propagated refusal | `src/farmbench/engine/drying.ts#preSaleStorageRiskView` |
| Recovery action | Re-test and drying update shared fields | `src/farmbench/engine/drying.ts#dryGrainLot` |
| Buyer/disposal gate | Livestock gate, consumption block, community sale block | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`, `src/farmbench/engine/food-safety.ts#lotConsumptionBlock`, `src/farmbench/engine/community.ts#neighbourSaleBlock` |
| Ledger/NAV settlement | Refused loads post no revenue; NAV keeps only real value | `src/farmbench/engine/scoring.ts#computeNav` |

Verdict: **Partially functional**
Evidence class: source-verified
