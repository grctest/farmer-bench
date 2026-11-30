# Gate 10 — Repeatable and economical (sugar beet)

A second season with the mandatory plow terminates without harness faults, but economy is unproven and the rotation-gate caller is unconfirmed.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Second-season plant/plow/sale orders use the same schemas. | `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `src/farmbench/tools/registry.ts#exportToolSchemas` |
| Registration/availability predicate | Guards fail safe: out-of-window and uncontracted paths warn or fall back rather than crash. | `src/farmbench/tools/registry.ts#availableToolsForState` |
| Handler | `invokeTool` handles repeat seasons without harness faults. | `src/farmbench/runner/dispatcher.ts#invokeTool` |
| Engine mutation | Rotation pressure prices the mandatory plow/rotation legacy via history-aware factors. | `src/farmbench/engine/crop-quality.ts#rotationPathogenPressure` |
| Scheduler/Night caller | `runTick` advances the second season identically; no season-index fault located. | `src/farmbench/engine/tick.ts#runTick` |
| Persisted state | Field history carries the beet year into the 3-year rotation. | `src/farmbench/engine/crop-quality.ts#rotationPathogenPressure` |
| Observation/alert | Rotation and deadline advisories recur in the new season. | `src/farmbench/engine/observe.ts#buildObservation` |
| Recovery action | Next-season plow is the terminal recovery; its enforcing caller is unconfirmed (see findings). | MISSING — plow-obligation enforcer |
| Buyer/disposal gate | Contract/fallback pricing repeats per season at current grade truth. | `src/farmbench/engine/timing-curves.ts#contractSettlementMode` |
| Ledger/NAV settlement | Support cost and viability post separately; `scoreFarmRun` aggregates without conflation. | `src/farmbench/engine/scoring.ts#scoreFarmRun`, `src/farmbench/engine/scoring.ts#computeNav` |

Economy notes: support cost is tracked separately from viability by construction, but no committed profitable beet reference is cited here, so economic viability is not verifiable from source alone.

Verdict: Partially functional
Evidence class: source-verified
