# Gate 10 — Repeatable and economical (sunflower)

Gate statement: A second season (two-year rotation) terminates without harness faults, guard paths fail safely, and support cost is separate from viability.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action | Second-season cycle completable | Work-order tools across years |
| Registration | Registry stable | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` |
| Availability predicate | Rotation-interval guards fail safely | Rotation-interval path |
| Handler | Completion re-entrant per season | `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` |
| Engine mutation | Score recomputed from components | `src/farmbench/engine/scoring.ts#scoreFarmRun` |
| Scheduler/Night caller | Multi-season tick terminates | `src/farmbench/engine/tick.ts#runTick` |
| Persisted state | NAV opens season two from settled one | `src/farmbench/engine/scoring.ts#computeNav` |
| Observation/alert | Second-season alerts fire | `src/farmbench/engine/observe.ts#buildObservation` |
| Recovery action | Support cost tracked separately | Ledger cost separation |
| Ledger/settlement | No harness fault; MISSING — committed profitable-reference artifact | MISSING — authoritative profitable sunflower reference |

Verdict: Partial — repeatable; economical claim not verifiable.
Evidence class: source-verified + committed-artifact (absence).
