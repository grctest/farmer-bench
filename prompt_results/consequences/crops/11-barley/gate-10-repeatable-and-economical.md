# Gate 10 — Repeatable and economical (barley)

Gate statement: a second season terminates without harness faults and support cost is separate from viability.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Full season via public tools over two years | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` |
| Registration/availability predicate | Multi-year phase progression allowed | `src/farmbench/tools/registry.ts#availableToolsForState` |
| Handler | 730-day replay supported | `src/farmbench/runner/dispatcher.ts#invokeTool` |
| Engine mutation | Rotation pressure and void factor carry | `src/farmbench/engine/crop-quality.ts#rotationPathogenPressure`, `src/farmbench/engine/timing-curves.ts#FINAL_PLANTING_VOID_FACTOR` |
| Scheduler/Night caller | Tick crosses year boundary | `src/farmbench/engine/tick.ts#runTick` |
| Persisted state | Stubble/straw and receivables carry | Field + ledger state |
| Observation/alert | Year-two observation shows legacy | `src/farmbench/engine/observe.ts#buildObservation` |
| Recovery action | Replant economics bounded year two | `src/farmbench/engine/timing-curves.ts#replantEconomics` |
| Buyer/disposal gate | Same discounts year two | `src/farmbench/engine/market-sale-paths.ts#GRADE_DISCOUNTS` |
| Ledger/NAV settlement | Forced-liquidation NAV separate | `src/farmbench/engine/scoring.ts#forcedLiquidationNav` |
| Gap | No barley two-season harness fixture | MISSING — barley repeat-season fixture |

Verdict: Partially functional
Evidence class: source-verified
