# Stage 4 — Weather and climate (sugar_beet)

**Stage verdict:** Partially functional  
**Evidence class:** source-verified (direct file/symbol reads). No runtime probe was run; no dispatcher path was executed.

## Intent

Celsius GDD, 4 C gate, crusting, waterlogging, frost and bolt/flowering forecast.

## Evidence matrix

| Claim | Evidence class | Exact source symbol | Live caller / path | Observed in source |
|---|---|---|---|---|
| Celsius GDD convention | source-verified | catalog/crops.ts#assertCanonicalGddUnits:59-89 | parseCropCatalog:93 | ambiguous F keys rejected; F inputs scale by 1.8 in canonical helpers |
| Crusting and replant | source-verified | engine/timing-curves.ts#CRUSTING_EMERGENCE-related helpers; crop-completion.ts planting completion | work-order replant path | stand loss and replant economics are live |
| Water and heat stress | source-verified | engine/yield.ts#WATER_STRESS_KY / #waterStressFactor | biologicalYield | ET deficit reaches yield |

## Complete trace

- Public tool/action and schema: see `src/farmbench/tools/registry.ts#TOOL_REGISTRY` (single ordered registry, `providerVisibleTools` filters placeholders) and `src/farmbench/tools/registry.ts#exportToolSchemas`.
- Registration and availability: `src/farmbench/tools/registry.ts#availableToolsForState` filters by phase, `available` predicate and active domain; no duplicate name is registered for the cited action.
- Dispatcher: `src/farmbench/runner/dispatcher.ts#invokeTool` validates/normalizes args (`validateToolArgs`/`normalizeToolArgKeys`) and routes to the registered `invoke` handler; no dispatcher path was executed in this audit.
- Handler -> engine mutation: cited handler calls the named pure engine helper below and returns a new `FarmState`; caller-supplied economics are ignored where the engine derives them from state.
- Scheduler / Night: `src/farmbench/engine/tick.ts#runTick` drives phase ticks; `src/farmbench/engine/agronomy.ts` runs the Night storage/spoilage sweep at phase `night`.
- Persistence and invariants: state is immutable-folded; `src/farmbench/engine/state/invariants.ts#assertStateInvariants` and `invariants-extra.ts` bound the relevant seams.
- Observation / ledger / NAV: `src/farmbench/engine/observe.ts#buildObservation` publishes the readout; `src/farmbench/engine/ledger.ts#postLedgerEntry` and `src/farmbench/engine/scoring.ts#computeNav` are the single cash and NAV authorities.

## Gaps and findings

No sugar-beet-specific bolt-heat publication was found under the exact symbol `predictedFloweringDayFor` for this crop; the generic `phenology.ts#predictedFloweringDayFor` is driven by crop stage thresholds.
