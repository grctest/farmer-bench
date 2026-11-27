# Stage 3 — Nutrition: good and bad (sugar_beet)

**Stage verdict:** Fully functional (source)  
**Evidence class:** source-verified (direct file/symbol reads). No runtime probe was run; no dispatcher path was executed.

## Intent

150 lb N/ac reference, uptake curve, denitrification and mass balance.

## Evidence matrix

| Claim | Evidence class | Exact source symbol | Live caller / path | Observed in source |
|---|---|---|---|---|
| Uptake and settlement move N/P/K | source-verified | engine/crop-nutrients.ts#applyCropNutrientUptake:187; #settleCropNutrientsAtHarvest:336 | agronomy.ts:931, crop-completion.ts:1349/1667 | nutrients move on persisted soil |
| Beta uptake curve | source-verified | engine/nutrient-demand.ts#cumulativeBetaUptake:617 / #betaUptakePeak:683 | recommendation and uptake rows | peak is state-derived |
| Excess late N lowers sucrose | source-verified | engine/crop-quality.ts#sugarBeetQuality:307-325 | harvestQualityOverlay | sugarContentPct penalised above 150 kg N/ha |

## Complete trace

- Public tool/action and schema: see `src/farmbench/tools/registry.ts#TOOL_REGISTRY` (single ordered registry, `providerVisibleTools` filters placeholders) and `src/farmbench/tools/registry.ts#exportToolSchemas`.
- Registration and availability: `src/farmbench/tools/registry.ts#availableToolsForState` filters by phase, `available` predicate and active domain; no duplicate name is registered for the cited action.
- Dispatcher: `src/farmbench/runner/dispatcher.ts#invokeTool` validates/normalizes args (`validateToolArgs`/`normalizeToolArgKeys`) and routes to the registered `invoke` handler; no dispatcher path was executed in this audit.
- Handler -> engine mutation: cited handler calls the named pure engine helper below and returns a new `FarmState`; caller-supplied economics are ignored where the engine derives them from state.
- Scheduler / Night: `src/farmbench/engine/tick.ts#runTick` drives phase ticks; `src/farmbench/engine/agronomy.ts` runs the Night storage/spoilage sweep at phase `night`.
- Persistence and invariants: state is immutable-folded; `src/farmbench/engine/state/invariants.ts#assertStateInvariants` and `invariants-extra.ts` bound the relevant seams.
- Observation / ledger / NAV: `src/farmbench/engine/observe.ts#buildObservation` publishes the readout; `src/farmbench/engine/ledger.ts#postLedgerEntry` and `src/farmbench/engine/scoring.ts#computeNav` are the single cash and NAV authorities.

## Gaps and findings

No crop-specific hard gate blocks a heavy late-N plan; the penalty reaches sucrose and grade, which is the advertised consequence.
