# Stage 3 — Rotation acceptance and soybean establishment (corn-to-soybean rotation seam)

**Stage verdict:** Partially functional  
**Evidence class:** source-verified (direct file/symbol reads). No runtime probe was run; no dispatcher path was executed.

## Intent

Soybean establishment accepted with relief from tight-rotation penalty.

## Evidence matrix

| Claim | Evidence class | Exact source symbol | Live caller / path | Observed in source |
|---|---|---|---|---|
| Acceptance | source-verified | field-history.ts#rotationAcceptance:107-157 and #plantingRotationQuality:549-565 | withPlantingHistoryQuality:571-584 | soybean after corn returns 1.0, corn after corn <1 |
| Legume successor bonus | source-verified | crop-quality.ts:600-616 x1.02; :1386-1407 -0.05 weed | harvestQualityOverlay | applied after legume predecessor |

## Complete trace

- Public tool/action and schema: see `src/farmbench/tools/registry.ts#TOOL_REGISTRY` (single ordered registry, `providerVisibleTools` filters placeholders) and `src/farmbench/tools/registry.ts#exportToolSchemas`.
- Registration and availability: `src/farmbench/tools/registry.ts#availableToolsForState` filters by phase, `available` predicate and active domain; no duplicate name is registered for the cited action.
- Dispatcher: `src/farmbench/runner/dispatcher.ts#invokeTool` validates/normalizes args (`validateToolArgs`/`normalizeToolArgKeys`) and routes to the registered `invoke` handler; no dispatcher path was executed in this audit.
- Handler -> engine mutation: cited handler calls the named pure engine helper below and returns a new `FarmState`; caller-supplied economics are ignored where the engine derives them from state.
- Scheduler / Night: `src/farmbench/engine/tick.ts#runTick` drives phase ticks; `src/farmbench/engine/agronomy.ts` runs the Night storage/spoilage sweep at phase `night`.
- Persistence and invariants: state is immutable-folded; `src/farmbench/engine/state/invariants.ts#assertStateInvariants` and `invariants-extra.ts` bound the relevant seams.
- Observation / ledger / NAV: `src/farmbench/engine/observe.ts#buildObservation` publishes the readout; `src/farmbench/engine/ledger.ts#postLedgerEntry` and `src/farmbench/engine/scoring.ts#computeNav` are the single cash and NAV authorities.

## Gaps and findings

CS-01: no absolute >1 establishment bonus from rotationAcceptance itself.
