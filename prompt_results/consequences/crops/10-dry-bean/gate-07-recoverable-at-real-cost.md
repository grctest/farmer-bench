# Gate 07 — Recoverable at real cost (dry bean)

Gate statement: re-drying, aeration, reconditioning and diversion are reachable, bounded and charged once without free full-value restoration.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Dry, aerate and sell/divert actions registered | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` |
| Registration/availability predicate | Availability respects phase and lot state | `src/farmbench/tools/registry.ts#availableToolsForState` |
| Handler | Dispatcher charges and mutates once | `src/farmbench/runner/dispatcher.ts#invokeTool` |
| Engine mutation | Dryer batch bounds hours/fuel; aeration moves moisture toward equilibrium | `src/farmbench/engine/drying.ts#planDryerBatch`, `#dryerBatchHours`, `#dryerBatchFuelGallons`, `#aerateGrainLot` |
| Scheduler/Night caller | Wet clock clears only when dry | `src/farmbench/engine/drying.ts#clearWetClockIfDry` |
| Persisted state | Moisture, hours, grade updated; shrink remains lost | `src/farmbench/engine/drying.ts#dryGrainLot` |
| Observation/alert | Post-recovery risk readout reflects residual risk | `src/farmbench/engine/drying.ts#grainStorageRiskReadout` |
| Recovery action | Re-dry/aerate/re-grade/feed diversion; residual dock remains | `src/farmbench/engine/drying.ts#estimateDrying`, `src/farmbench/engine/market-sale-paths.ts#contractFallbackPriceCents` |
| Buyer/disposal gate | Downgraded lot cannot return to premium without new grade truth | `src/farmbench/engine/market-sale-paths.ts#GRADE_DISCOUNTS` |
| Ledger/NAV settlement | Fuel, fee and freight post once; no double charge | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/drying.ts#commercialDryingFeeCents` |
| Gap | Over-dry heat damage recovery has generic heat share only | MISSING — bean-specific heat-damage recondition path |

Verdict: Partially functional
Evidence class: source-verified
