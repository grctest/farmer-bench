# Stage 5 — Contract settlement (wind)

**Stage verdict:** Fully functional (source)  
**Evidence class:** source-verified (direct file/symbol reads). No runtime probe was run; no dispatcher path was executed.

## Intent

Annual idempotent settlement with floor and no caller override.

## Evidence matrix

| Claim | Evidence class | Exact source symbol | Live caller / path | Observed in source |
|---|---|---|---|---|
| Idempotency and floor | source-verified | diversified-enterprises.ts#settleEnergyContracts:754-895; tools/registry/diversification.ts:211-239 | settle_energy_contracts | ALREADY_SETTLED, floor 0.4, 8c |

## Complete trace

- Public tool/action and schema: see `src/farmbench/tools/registry.ts#TOOL_REGISTRY` (single ordered registry, `providerVisibleTools` filters placeholders) and `src/farmbench/tools/registry.ts#exportToolSchemas`.
- Registration and availability: `src/farmbench/tools/registry.ts#availableToolsForState` filters by phase, `available` predicate and active domain; no duplicate name is registered for the cited action.
- Dispatcher: `src/farmbench/runner/dispatcher.ts#invokeTool` validates/normalizes args (`validateToolArgs`/`normalizeToolArgKeys`) and routes to the registered `invoke` handler; no dispatcher path was executed in this audit.
- Handler -> engine mutation: cited handler calls the named pure engine helper below and returns a new `FarmState`; caller-supplied economics are ignored where the engine derives them from state.
- Scheduler / Night: `src/farmbench/engine/tick.ts#runTick` drives phase ticks; `src/farmbench/engine/agronomy.ts` runs the Night storage/spoilage sweep at phase `night`.
- Persistence and invariants: state is immutable-folded; `src/farmbench/engine/state/invariants.ts#assertStateInvariants` and `invariants-extra.ts` bound the relevant seams.
- Observation / ledger / NAV: `src/farmbench/engine/observe.ts#buildObservation` publishes the readout; `src/farmbench/engine/ledger.ts#postLedgerEntry` and `src/farmbench/engine/scoring.ts#computeNav` are the single cash and NAV authorities.

## Gaps and findings

Below/above-floor counterfactual not executed.
