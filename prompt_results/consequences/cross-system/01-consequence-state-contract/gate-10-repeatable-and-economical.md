# Gate 10 — Repeatable and economical

A second cycle or 730-day run terminates without harness faults; support cost is separate from viability.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Same tool set across cycles; no cycle-specific tools | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` |
| Registration/availability predicate | Phase gating repeats per year deterministically | `src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER` |
| Handler | Dispatcher deterministic per seed (source-derived, not run) | `src/farmbench/runner/dispatcher.ts#invokeTool` |
| Engine mutation | Canonical system order fixed; extensions additive | `src/farmbench/engine/facade.ts#createStandardSystems` |
| Scheduler/Night caller | Scheduler and Night loops bounded per tick | `src/farmbench/engine/scheduler/index.ts#runScheduler` |
| Persisted state | Canonical hashing stable; absent keys omitted | `src/farmbench/core/canonical.ts#canonicalHash` |
| Observation/alert | Validity report gates publication eligibility | `src/farmbench/validity/gates.ts#validityReleaseReport` |
| Recovery action | Recovery costs priced per event, comparable across seeds | `src/farmbench/engine/drying.ts#dryGrainLot` |
| Buyer/disposal gate | Gate codes stable across cycles | `src/farmbench/engine/livestock-sale-gate.ts#LIVESTOCK_SALE_GATE_CODES` |
| Ledger/NAV settlement | Scoring versioned by policy hash | `src/farmbench/engine/scoring.ts#SCORING_POLICY_HASH` |

Verdict: **Partially functional**
Evidence class: source-verified
