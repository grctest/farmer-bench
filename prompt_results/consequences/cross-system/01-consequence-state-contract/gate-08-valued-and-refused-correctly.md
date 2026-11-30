# Gate 8 — Valued and refused correctly

Every sale and disposal outlet consumes the same persisted grade, hold, withdrawal, and safety truth.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Spot, elevator, direct, processing, donation sale tools | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` |
| Registration/availability predicate | Outlet availability does not bypass grade truth | `src/farmbench/tools/registry.ts#availableToolsForState` |
| Handler | Sale handlers call shared gates | `src/farmbench/runner/dispatcher.ts#invokeTool` |
| Engine mutation | Effective grade derived from persisted lot fields | `src/farmbench/engine/drying.ts#effectiveGradeForLot` |
| Scheduler/Night caller | No Night path overrides sale gates | `src/farmbench/engine/tick.ts#runTick` |
| Persisted state | Grade, hold-until-tick, withdrawal persist on lot/herd | `src/farmbench/engine/state/storage-state.ts#InventoryLotState` |
| Observation/alert | Pre-sale risk view warns before refusal | `src/farmbench/engine/drying.ts#preSaleStorageRiskView` |
| Recovery action | Re-test/drying updates same fields buyers read | `src/farmbench/engine/drying.ts#dryGrainLot` |
| Buyer/disposal gate | Consumption block and livestock gate share authority | `src/farmbench/engine/food-safety.ts#lotConsumptionBlock`, `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` |
| Ledger/NAV settlement | Refused lots post no revenue; NAV keeps lot value only | `src/farmbench/engine/scoring.ts#computeNav` |

Verdict: **Partially functional**
Evidence class: source-verified
