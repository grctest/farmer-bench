# Stage 7 — Growth and monitoring (alfalfa)

**Stage verdict:** Partially functional  
**Evidence class:** source-verified (direct file/symbol reads). No runtime probe was run; no dispatcher path was executed.

## Intent

Per-cut stand advance with observable stand age and stage.

## Evidence matrix

| Claim | Evidence class | Exact source symbol | Live caller / path | Observed in source |
|---|---|---|---|---|
| Stand helpers | source-verified | phenology.ts#createCropStand / #stageForGdd / #advanceStandDayWithClimate | daily tick | per-cut GDD resets by forage cut path |
| Stand age readout | source-verified | tools/registry/observability.ts:867; observe-views.ts:1631 | get_field_status | standAgeFactor published |
| Age decay | source-verified | crop-quality.ts#alfalfaStandAgeFactor:534-537 | forage quality and storage decay | -12%/yr floor 0.65 - AF-01 |

## Complete trace

- Public tool/action and schema: see `src/farmbench/tools/registry.ts#TOOL_REGISTRY` (single ordered registry, `providerVisibleTools` filters placeholders) and `src/farmbench/tools/registry.ts#exportToolSchemas`.
- Registration and availability: `src/farmbench/tools/registry.ts#availableToolsForState` filters by phase, `available` predicate and active domain; no duplicate name is registered for the cited action.
- Dispatcher: `src/farmbench/runner/dispatcher.ts#invokeTool` validates/normalizes args (`validateToolArgs`/`normalizeToolArgKeys`) and routes to the registered `invoke` handler; no dispatcher path was executed in this audit.
- Handler -> engine mutation: cited handler calls the named pure engine helper below and returns a new `FarmState`; caller-supplied economics are ignored where the engine derives them from state.
- Scheduler / Night: `src/farmbench/engine/tick.ts#runTick` drives phase ticks; `src/farmbench/engine/agronomy.ts` runs the Night storage/spoilage sweep at phase `night`.
- Persistence and invariants: state is immutable-folded; `src/farmbench/engine/state/invariants.ts#assertStateInvariants` and `invariants-extra.ts` bound the relevant seams.
- Observation / ledger / NAV: `src/farmbench/engine/observe.ts#buildObservation` publishes the readout; `src/farmbench/engine/ledger.ts#postLedgerEntry` and `src/farmbench/engine/scoring.ts#computeNav` are the single cash and NAV authorities.

## Gaps and findings

Prompt's -8%/yr claim does not match source.
