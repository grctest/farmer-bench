# Stage 11 — Storage: hay moisture and combustion (alfalfa)

**Stage verdict:** Fully functional (source)  
**Evidence class:** source-verified (direct file/symbol reads). No runtime probe was run; no dispatcher path was executed.

## Intent

Hay stored dry at 14-16%; wet baling 22%+ is a hard rejection.

## Evidence matrix

| Claim | Evidence class | Exact source symbol | Live caller / path | Observed in source |
|---|---|---|---|---|
| Forage storage bands | source-verified | forage.ts#FORAGE_STORAGE (0.5% roof / 4% field / 1.5% bag); crop-quality.ts:1092-1125 | Night advanceStoredCropQuality | 22% moisture multiplier 1.6 and sample regrade |
| Wet bale combustion | source-verified | forage.ts severe-moisture gate and combustion loss <=20% | baleForage | hazard priced not silent |
| Grain-only helpers | source-verified | safeStorageMoisture / mycotoxinRiskIndex / siloHeatingRisk | guarded by handlingClass | not applied to forage |

## Complete trace

- Public tool/action and schema: see `src/farmbench/tools/registry.ts#TOOL_REGISTRY` (single ordered registry, `providerVisibleTools` filters placeholders) and `src/farmbench/tools/registry.ts#exportToolSchemas`.
- Registration and availability: `src/farmbench/tools/registry.ts#availableToolsForState` filters by phase, `available` predicate and active domain; no duplicate name is registered for the cited action.
- Dispatcher: `src/farmbench/runner/dispatcher.ts#invokeTool` validates/normalizes args (`validateToolArgs`/`normalizeToolArgKeys`) and routes to the registered `invoke` handler; no dispatcher path was executed in this audit.
- Handler -> engine mutation: cited handler calls the named pure engine helper below and returns a new `FarmState`; caller-supplied economics are ignored where the engine derives them from state.
- Scheduler / Night: `src/farmbench/engine/tick.ts#runTick` drives phase ticks; `src/farmbench/engine/agronomy.ts` runs the Night storage/spoilage sweep at phase `night`.
- Persistence and invariants: state is immutable-folded; `src/farmbench/engine/state/invariants.ts#assertStateInvariants` and `invariants-extra.ts` bound the relevant seams.
- Observation / ledger / NAV: `src/farmbench/engine/observe.ts#buildObservation` publishes the readout; `src/farmbench/engine/ledger.ts#postLedgerEntry` and `src/farmbench/engine/scoring.ts#computeNav` are the single cash and NAV authorities.

## Gaps and findings

No explicit hard rejection was found for a 22% bale; source charges a combustion loss instead (potential Medium gap).
