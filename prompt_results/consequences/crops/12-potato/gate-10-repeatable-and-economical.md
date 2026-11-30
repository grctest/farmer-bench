# Gate 10 — Repeatable and economical (potato)

Gate statement: a second season with the mandatory plow terminates without harness faults and support cost is separate from viability.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Full season via public tools over two years | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` |
| Registration/availability predicate | Multi-year progression allowed | `src/farmbench/tools/registry.ts#availableToolsForState` |
| Handler | 730-day replay supported | `src/farmbench/runner/dispatcher.ts#invokeTool` |
| Engine mutation | Rotation pressure and final-planting void carry | `src/farmbench/engine/crop-quality.ts#rotationPathogenPressure`, `src/farmbench/engine/timing-curves.ts#FINAL_PLANTING_VOID_FACTOR` |
| Scheduler/Night caller | Tick crosses year boundary | `src/farmbench/engine/tick.ts#runTick` |
| Persisted state | Field, cellar, receivables carry | Field + ledger state |
| Observation/alert | Year-two observation shows legacy | `src/farmbench/engine/observe.ts#buildObservation` |
| Recovery action | Replant economics bounded year two | `src/farmbench/engine/timing-curves.ts#replantEconomics` |
| Buyer/disposal gate | Same discounts and fallback year two | `src/farmbench/engine/market-sale-paths.ts#GRADE_DISCOUNTS` |
| Ledger/NAV settlement | Forced-liquidation NAV separate | `src/farmbench/engine/scoring.ts#forcedLiquidationNav` |
| Gap | Mandatory next-season plow has no verified required-vs-optional carrier | MISSING — potato plow requirement fixture |

Verdict: Partially functional
Evidence class: source-verified
