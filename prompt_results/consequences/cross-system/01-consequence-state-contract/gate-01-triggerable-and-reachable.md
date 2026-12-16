# Gate 1 - Triggerable and reachable

**Verdict: PASS**

- Evidence class: source-verified.
- Public surface / schema: one immutable registry `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, filtered by `#availableToolsForState` and `#providerVisibleTools`, dispatched through `src/farmbench/runner/dispatcher.ts#invokeTool`.
- Registration/availability predicate: phase + per-entry `available(state)` + prerequisite domains (`src/farmbench/tools/registry.ts#availableToolsForState`).
- Handler -> engine mutation: tool handlers return a replacement `FarmState`; engine systems mutate through `src/farmbench/engine/tick.ts#runTick` in `#CANONICAL_SYSTEM_ORDER`.
- Scheduler/Night caller: `src/farmbench/engine/systems.ts#createStandardSystems`; `src/farmbench/engine/facade.ts#endPhase`.
- Persisted state: `src/farmbench/engine/state/types.ts#FarmState` (core + optional `ExtendedFarmSystems`).
- Observation/alert: `src/farmbench/engine/observe.ts#buildObservation`.
- Recovery action: per-domain tools reachable through the registry.
- Buyer/disposal gate: `src/farmbench/engine/food-safety.ts#lotConsumptionBlock`, `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`.
- Ledger/NAV: `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/scoring.ts#computeNav`.

No prose-only contract surface was found: every anchor named in the prompt (state seams, invariants, scoring, observation, persistence) resolves to an exported live symbol.
