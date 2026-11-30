# Gate 3 — Progressive and bounded

Repeated exposure compounds loss under published clamps; no unbounded snowball or instant reset.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Repeated exposure needs no repeated tool | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` |
| Registration/availability predicate | Compounding is time-gated | `src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER` |
| Handler | Night handlers compound per tick | `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` |
| Engine mutation | Bin spoilage and shrink accrue with bounds | `src/farmbench/engine/drying.ts#wetBinSpoilageBu`, `#grainNightShrinkLoss` |
| Scheduler/Night caller | Breakdown hazard grows; overdue orders cancel past cap | `src/farmbench/engine/crop-completion-harvest.ts#breakdownHazard`, `src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision` |
| Persisted state | Mycotoxin risk index and heat damage bounded | `src/farmbench/engine/bin-entry.ts#mycotoxinRiskIndex` |
| Observation/alert | Escalating projections per hop | `src/farmbench/engine/observe-alerts.ts#fieldDecisionProjection` |
| Recovery action | Paid breaks stop compounding; residual kept | `src/farmbench/engine/drying.ts#dryGrainLot` |
| Buyer/disposal gate | Effective grade tracks compounded damage | `src/farmbench/engine/drying.ts#effectiveGradeForLot` |
| Ledger/NAV settlement | Compounded losses settle as bounded integers | `src/farmbench/engine/scoring.ts#computeNav` |

Verdict: **Partially functional**
Evidence class: source-verified
