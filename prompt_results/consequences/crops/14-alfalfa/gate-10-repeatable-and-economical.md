# Gate 10 — Repeatable and economical (alfalfa)

Second and third seasons reach terminal state without harness faults, but economy is unproven and the price basis carries prompt-vs-source drift.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Repeat-season seed/cut/bale/terminate/sale orders use the same schemas. | `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `src/farmbench/tools/registry.ts#exportToolSchemas` |
| Registration/availability predicate | Guards fail safe: late and uncontracted paths warn or fall back rather than crash. | `src/farmbench/tools/registry.ts#availableToolsForState` |
| Handler | `invokeTool` handles repeat seasons without harness faults. | `src/farmbench/runner/dispatcher.ts#invokeTool` |
| Engine mutation | Stand age advances toward the 0.65 floor; stand value falls via `perennialStandValueCents`. | `src/farmbench/engine/crop-quality.ts#alfalfaStandAgeFactor`, `src/farmbench/engine/crop-valuation.ts#perennialStandValueCents` |
| Scheduler/Night caller | `runTick` advances repeat seasons identically; no season-index fault located. | `src/farmbench/engine/tick.ts#runTick` |
| Persisted state | Perennial stand and field history carry across all three seasons. | `src/farmbench/engine/crop-quality.ts#alfalfaStandAgeFactor` |
| Observation/alert | Stand-age and legacy advisories recur each season. | `src/farmbench/engine/observe.ts#buildObservation` |
| Recovery action | Terminate-and-rotate ends the trial for a charge at any season. | `src/farmbench/engine/intercropping.ts#terminateIntercrop` |
| Buyer/disposal gate | Contract/fallback pricing repeats per season at current grade truth. | `src/farmbench/engine/timing-curves.ts#contractSettlementMode` |
| Ledger/NAV settlement | Support cost and viability post separately; `scoreFarmRun` aggregates without conflation. | `src/farmbench/engine/scoring.ts#scoreFarmRun`, `src/farmbench/engine/scoring.ts#computeNav` |

Economy notes: support cost is tracked separately from viability by construction, but no committed profitable alfalfa reference is cited here and the prompt's 20,000¢/t figure conflicts with the catalog 15,000¢/t spot basis, so economic viability is not verifiable from source alone.

Verdict: Partially functional
Evidence class: source-verified
