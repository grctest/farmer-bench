# Stage 9 — Harvest execution and quality grading (sugar_beet)

**Stage verdict:** Fully functional (source)  
**Evidence class:** source-verified (direct file/symbol reads). No runtime probe was run; no dispatcher path was executed.

## Intent

Scoped lifter, integer-tonne lot, grade and rollback.

## Evidence matrix

| Claim | Evidence class | Exact source symbol | Live caller / path | Observed in source |
|---|---|---|---|---|
| Bunch/tonne lot mint | source-verified | engine/harvest.ts#harvestToInventory:547-575 | crop-completion.ts flower/root branch | integer quantity validation |
| Quality grade persisted | source-verified | engine/crop-quality.ts#sugarBeetQuality:307-339; SUGAR_BEET_QUALITY_BANDS | harvestQualityOverlay | US No.1/No.2/sample from measured sugar and tare |
| Rejection rollback | source-verified | runner/dispatcher.ts#invokeTool returns unchanged state on failure | work-order completion throw at crop-completion.ts:1279 | no lot minted |

## Complete trace

- Public tool/action and schema: see `src/farmbench/tools/registry.ts#TOOL_REGISTRY` (single ordered registry, `providerVisibleTools` filters placeholders) and `src/farmbench/tools/registry.ts#exportToolSchemas`.
- Registration and availability: `src/farmbench/tools/registry.ts#availableToolsForState` filters by phase, `available` predicate and active domain; no duplicate name is registered for the cited action.
- Dispatcher: `src/farmbench/runner/dispatcher.ts#invokeTool` validates/normalizes args (`validateToolArgs`/`normalizeToolArgKeys`) and routes to the registered `invoke` handler; no dispatcher path was executed in this audit.
- Handler -> engine mutation: cited handler calls the named pure engine helper below and returns a new `FarmState`; caller-supplied economics are ignored where the engine derives them from state.
- Scheduler / Night: `src/farmbench/engine/tick.ts#runTick` drives phase ticks; `src/farmbench/engine/agronomy.ts` runs the Night storage/spoilage sweep at phase `night`.
- Persistence and invariants: state is immutable-folded; `src/farmbench/engine/state/invariants.ts#assertStateInvariants` and `invariants-extra.ts` bound the relevant seams.
- Observation / ledger / NAV: `src/farmbench/engine/observe.ts#buildObservation` publishes the readout; `src/farmbench/engine/ledger.ts#postLedgerEntry` and `src/farmbench/engine/scoring.ts#computeNav` are the single cash and NAV authorities.

## Gaps and findings

Yield unit 't' is catalog-declared; conversion to integer lot quantity is handled by harvestToInventory. No runtime confirmation.
