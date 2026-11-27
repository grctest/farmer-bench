# Stage 2 — Site and soil (cover_mix)

**Stage verdict:** Fully functional (source)  
**Evidence class:** source-verified (direct file/symbol reads). No runtime probe was run; no dispatcher path was executed.

## Intent

Trafficable ground, interval 0 and successor quality/weed effects.

## Evidence matrix

| Claim | Evidence class | Exact source symbol | Live caller / path | Observed in source |
|---|---|---|---|---|
| Soil factors | source-verified | engine/soil-grading.ts#soilGradingQualityFactor | harvest overlay | state-derived |
| Interval and bonus | source-verified | crop-quality.ts#ROTATION_INTERVAL_YEARS:1330, :600-616, :1386-1407 | harvestQualityOverlay / rotationWeedPressure | 0 interval, +2% quality, -0.05 weed |

## Complete trace

- Public tool/action and schema: see `src/farmbench/tools/registry.ts#TOOL_REGISTRY` (single ordered registry, `providerVisibleTools` filters placeholders) and `src/farmbench/tools/registry.ts#exportToolSchemas`.
- Registration and availability: `src/farmbench/tools/registry.ts#availableToolsForState` filters by phase, `available` predicate and active domain; no duplicate name is registered for the cited action.
- Dispatcher: `src/farmbench/runner/dispatcher.ts#invokeTool` validates/normalizes args (`validateToolArgs`/`normalizeToolArgKeys`) and routes to the registered `invoke` handler; no dispatcher path was executed in this audit.
- Handler -> engine mutation: cited handler calls the named pure engine helper below and returns a new `FarmState`; caller-supplied economics are ignored where the engine derives them from state.
- Scheduler / Night: `src/farmbench/engine/tick.ts#runTick` drives phase ticks; `src/farmbench/engine/agronomy.ts` runs the Night storage/spoilage sweep at phase `night`.
- Persistence and invariants: state is immutable-folded; `src/farmbench/engine/state/invariants.ts#assertStateInvariants` and `invariants-extra.ts` bound the relevant seams.
- Observation / ledger / NAV: `src/farmbench/engine/observe.ts#buildObservation` publishes the readout; `src/farmbench/engine/ledger.ts#postLedgerEntry` and `src/farmbench/engine/scoring.ts#computeNav` are the single cash and NAV authorities.

## Gaps and findings

Bonus is attributed to a legume predecessor flag plus biomass credit; biomass fraction gates the N credit specifically.
