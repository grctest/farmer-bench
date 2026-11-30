# Gate 10 — Repeatable and economical (cover mix)

A second season reaches terminal state without harness faults, but economy is credit-only and support cost is separate from viability.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Repeat-season interseed/terminate/graze orders use the same schemas. | `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `src/farmbench/tools/registry.ts#exportToolSchemas` |
| Registration/availability predicate | Guards fail safe: late and unterminated paths warn rather than crash. | `src/farmbench/tools/registry.ts#availableToolsForState` |
| Handler | `invokeTool` handles repeat seasons without harness faults. | `src/farmbench/runner/dispatcher.ts#invokeTool` |
| Engine mutation | Seedbank and legacy compound across seasons through verified callers. | `src/farmbench/engine/soil.ts#advanceWeedSeedbank` |
| Scheduler/Night caller | `runTick` advances repeat seasons identically; no season-index fault located. | `src/farmbench/engine/tick.ts#runTick` |
| Persisted state | Seedbank, residue and watermark history carry across seasons. | `src/farmbench/engine/soil.ts#advanceWeedSeedbank` |
| Observation/alert | Biomass and deadline advisories recur each season. | `src/farmbench/engine/intercropping.ts#intercropAlerts` |
| Recovery action | Seasonal re-seed and termination remain available at a charge. | `src/farmbench/engine/intercropping.ts#terminateIntercrop` |
| Buyer/disposal gate | Still no sale in season two; credit-only economics repeat. | `src/farmbench/engine/scoring.ts#soilServiceCreditCents` |
| Ledger/NAV settlement | Support cost and viability post separately; `scoreFarmRun` aggregates without conflation. | `src/farmbench/engine/scoring.ts#scoreFarmRun`, `src/farmbench/engine/scoring.ts#computeNav` |

Economy notes: there is no sale revenue by design, so viability is the credit plus follower effects minus seed/labour; no committed profitable reference is cited here, so it is not verifiable from source alone.

Verdict: Partially functional
Evidence class: source-verified
