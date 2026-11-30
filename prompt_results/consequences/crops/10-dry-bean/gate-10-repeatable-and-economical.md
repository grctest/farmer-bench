# Gate 10 — Repeatable and economical (dry bean)

Gate statement: a second season on the three-year rotation terminates without harness faults and support cost is separate from viability.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Full season achievable via public tools over two years | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` |
| Registration/availability predicate | Phase guards allow multi-year progression | `src/farmbench/tools/registry.ts#availableToolsForState` |
| Handler | Dispatcher supports 730-day horizon replay | `src/farmbench/runner/dispatcher.ts#invokeTool` |
| Engine mutation | Rotation pressure and final-planting void carry into year two | `src/farmbench/engine/crop-quality.ts#rotationPathogenPressure`, `src/farmbench/engine/timing-curves.ts#FINAL_PLANTING_VOID_FACTOR` |
| Scheduler/Night caller | Tick runs across year boundary without fault | `src/farmbench/engine/tick.ts#runTick` |
| Persisted state | Field history, residue and receivables carry | Field history state |
| Observation/alert | Year-two observation still shows legacy pressure | `src/farmbench/engine/observe.ts#buildObservation` |
| Recovery action | Replant economics bounded in year two | `src/farmbench/engine/timing-curves.ts#replantEconomics` |
| Buyer/disposal gate | Year-two sale uses same discount table | `src/farmbench/engine/market-sale-paths.ts#GRADE_DISCOUNTS` |
| Ledger/NAV settlement | Forced-liquidation NAV guards insolvency separately | `src/farmbench/engine/scoring.ts#forcedLiquidationNav` |
| Gap | Three-year sunflower→dry-bean rotation repeat has no bean-specific harness gold path | MISSING — `dry_bean` two-season repeat fixture |

Verdict: Partially functional
Evidence class: source-verified
