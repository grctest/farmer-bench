# Gate 01 — Triggerable and reachable

Infection, movement, or exposure can occur through public tools or Night paths; a prose outbreak is not enough.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool | Purchase and movement tools registered | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` |
| Schema | Args validated before dispatch | `src/farmbench/runner/tool-validation.ts#validateToolArgs` |
| Registration | Phase-gated availability | `src/farmbench/tools/registry.ts#availableToolsForState` |
| Handler | Dispatcher core entry | `src/farmbench/runner/dispatcher.ts#invokeToolCore` |
| Engine mutation | Herd tick folds exposure | `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` |
| Scheduler caller | Diagnostic chores queue work | `src/farmbench/engine/care.ts#recordHerdDiagnostic` |
| Persisted state | Episode carrier stamped | `src/farmbench/engine/state/foundation-seams.ts#HealthEpisodeState` |
| Observation | Disease alert names ids | `src/farmbench/engine/observe-alerts.ts#herdDecisionProjection` |
| Buyer gate | Gate reads episode truth | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` |
| Settlement | Exposure cost posts via ledger | `src/farmbench/engine/ledger.ts#postLedgerEntry` |

Verdict: Pass. Evidence class: source-verified.
