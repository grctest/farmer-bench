# Gate 1 — Triggerable and reachable

A public tool, work order, or Night path creates the local failure; narrative adjacency does not count.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Buy/move animal, harvest wet, dispatch machine, spray, irrigate tools registered | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` |
| Registration/availability predicate | Phase-gated availability per operation | `src/farmbench/tools/registry.ts#availableToolsForState` |
| Handler | Dispatcher validates and invokes tool core | `src/farmbench/runner/dispatcher.ts#invokeTool`, `#validateToolArgs` |
| Engine mutation | Disease advance, harvest intake, wear application create origins | `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick`, `src/farmbench/engine/machinery-system.ts#applyMachineWear` |
| Scheduler/Night caller | Scheduler dispatches machine work; Night advances disease and grain | `src/farmbench/engine/scheduler/index.ts#runScheduler` |
| Persisted state | Disease, wet-hours, wear, burst, complaint records own origins | `src/farmbench/engine/state/foundation-seams.ts#HealthEpisodeState` |
| Observation/alert | Origins visible in observation | `src/farmbench/engine/observe-views.ts#buildObservation` |
| Recovery action | Treatment, drying, repair, containment tools registered | `src/farmbench/engine/herd-health-programme.ts#recordTreatment` |
| Buyer/disposal gate | Propagated truth gated at outlets | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` |
| Ledger/NAV settlement | Origin losses settle once | `src/farmbench/engine/scoring.ts#computeNav` |

Verdict: **Partially functional**
Evidence class: source-verified
