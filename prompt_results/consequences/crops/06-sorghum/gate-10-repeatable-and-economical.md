# Gate 10 — Repeatable and economical (sorghum)

Gate statement: A second season terminates without harness faults, guard paths fail safely, and the drought-hedge economics are reported separately from viability.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action | Second-season cycle completable | Work-order tools across years |
| Registration | Registry stable across seasons | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` |
| Availability predicate | Guards reject illegal orders safely | Availability predicates |
| Handler | Completion re-entrant per season | `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` |
| Engine mutation | Score recomputed from components | `src/farmbench/engine/scoring.ts#scoreFarmRun` |
| Scheduler/Night caller | Multi-season tick terminates | `src/farmbench/engine/tick.ts#runTick` |
| Persisted state | NAV opens season two from settled one | `src/farmbench/engine/scoring.ts#computeNav` |
| Observation/alert | Second-season alerts fire normally | `src/farmbench/engine/observe.ts#buildObservation` |
| Recovery action | Support cost tracked separately | Ledger cost separation |
| Ledger/settlement | No harness fault; MISSING — committed hot-dry vs good-site hedge artifact | MISSING — multi-site sorghum/corn economic comparison |

Verdict: Partial — repeatable; hedge economics not verifiable without committed artifact.
Evidence class: source-verified + committed-artifact (absence).
