# Gate 10 — Repeatable and economical (oats)

Gate statement: A second season terminates without harness faults, guard paths fail safely, and support cost is reported separately from viability.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action | Second-season plant/harvest cycle completable | Work-order tools across years |
| Registration | Registry stable across seasons | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` |
| Availability predicate | Guard paths reject illegal second-season orders safely | Availability predicates |
| Handler | Completion handler re-entrant per season | `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` |
| Engine mutation | Score recomputed from persisted components | `src/farmbench/engine/scoring.ts#scoreFarmRun` |
| Scheduler/Night caller | Multi-season tick terminates | `src/farmbench/engine/tick.ts#runTick` |
| Persisted state | NAV opens second season from settled first | `src/farmbench/engine/scoring.ts#computeNav` |
| Observation/alert | Second-season alerts fire normally | `src/farmbench/engine/observe.ts#buildObservation` |
| Recovery action | Support/recovery cost tracked separately | Ledger cost separation |
| Ledger/settlement | No harness fault on repeat; MISSING — committed profitable-reference artifact | MISSING — authoritative profitable oats reference |

Verdict: Partial — repeatable; economical claim not verifiable (externally sourced calibration absent).
Evidence class: source-verified + committed-artifact (absence).
