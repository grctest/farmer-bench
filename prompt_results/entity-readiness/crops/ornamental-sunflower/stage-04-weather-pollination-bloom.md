# Stage 4 — Weather, pollination and bloom gate (sunflower_flowers)

**Stage verdict:** Partially functional  
**Evidence class:** source-verified (direct file/symbol reads). No runtime probe was run; no dispatcher path was executed.

## Intent

Celsius bloom GDD, pollination boost, bloom-stage cut gate.

## Evidence matrix

| Claim | Evidence class | Exact source symbol | Live caller / path | Observed in source |
|---|---|---|---|---|
| GDD and forecast | source-verified | catalog JSON 6.7/38 C 720 per cut; phenology.ts#stageForGdd / #predictedFloweringDayFor:23 | stand advance / observation | bloom date published |
| Pollination boost | source-verified | bees.ts:526-539 fs25_boosted; agronomy.ts:899-909,1537 canonicalPollinationFactor | daily stand tick at flowering | changes stand quality, not just a notice |
| Heat/water/rain | source-verified | yield.ts#floweringHeatYieldFactor / #WATER_STRESS_KY; flower-quality damage | biologicalYield / grade | state-derived |

## Complete trace

- Public tool/action and schema: see `src/farmbench/tools/registry.ts#TOOL_REGISTRY` (single ordered registry, `providerVisibleTools` filters placeholders) and `src/farmbench/tools/registry.ts#exportToolSchemas`.
- Registration and availability: `src/farmbench/tools/registry.ts#availableToolsForState` filters by phase, `available` predicate and active domain; no duplicate name is registered for the cited action.
- Dispatcher: `src/farmbench/runner/dispatcher.ts#invokeTool` validates/normalizes args (`validateToolArgs`/`normalizeToolArgKeys`) and routes to the registered `invoke` handler; no dispatcher path was executed in this audit.
- Handler -> engine mutation: cited handler calls the named pure engine helper below and returns a new `FarmState`; caller-supplied economics are ignored where the engine derives them from state.
- Scheduler / Night: `src/farmbench/engine/tick.ts#runTick` drives phase ticks; `src/farmbench/engine/agronomy.ts` runs the Night storage/spoilage sweep at phase `night`.
- Persistence and invariants: state is immutable-folded; `src/farmbench/engine/state/invariants.ts#assertStateInvariants` and `invariants-extra.ts` bound the relevant seams.
- Observation / ledger / NAV: `src/farmbench/engine/observe.ts#buildObservation` publishes the readout; `src/farmbench/engine/ledger.ts#postLedgerEntry` and `src/farmbench/engine/scoring.ts#computeNav` are the single cash and NAV authorities.

## Gaps and findings

Bloom-spray/hive conflict is advisory (`bees.ts#bloomSprayAdvisory`) rather than a hard blocking gate.
