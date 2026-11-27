# Stage 2 — Site and soil: best and worst ground (sugar_beet)

**Stage verdict:** Partially functional  
**Evidence class:** source-verified (direct file/symbol reads). No runtime probe was run; no dispatcher path was executed.

## Intent

Deep, stone-free, well-drained ground; rotation interval and pathogen pressure must be live.

## Evidence matrix

| Claim | Evidence class | Exact source symbol | Live caller / path | Observed in source |
|---|---|---|---|---|
| Soil class, compaction, stone penalties consumed by crop quality | source-verified | engine/soil-grading.ts#soilGradingQualityFactor; engine/crop-quality.ts#harvestQualityOverlay | crop-completion harvest path | state-derived factor, not catalog text |
| 3-year interval and pathogen pressure | source-verified | engine/crop-quality.ts#ROTATION_INTERVAL_YEARS:1317 and #rotationPathogenPressure:1357 | rotationAcceptance / harvest overlay | interval 3 enforced as a yield penalty |
| Next-season plow required | source-verified | engine/crop-completion.ts#PLOW_REQUIRED_AFTER_CROPS:259 and :2398-2438; #applyCropWorkOrderCompletion:916; engine/crop-operations.ts:1476-1489 | harvest sets plowRequiredNext, next planting applies 0.85 factor, till clears it | mandatory priced next-season plow is live |

## Complete trace

- Public tool/action and schema: see `src/farmbench/tools/registry.ts#TOOL_REGISTRY` (single ordered registry, `providerVisibleTools` filters placeholders) and `src/farmbench/tools/registry.ts#exportToolSchemas`.
- Registration and availability: `src/farmbench/tools/registry.ts#availableToolsForState` filters by phase, `available` predicate and active domain; no duplicate name is registered for the cited action.
- Dispatcher: `src/farmbench/runner/dispatcher.ts#invokeTool` validates/normalizes args (`validateToolArgs`/`normalizeToolArgKeys`) and routes to the registered `invoke` handler; no dispatcher path was executed in this audit.
- Handler -> engine mutation: cited handler calls the named pure engine helper below and returns a new `FarmState`; caller-supplied economics are ignored where the engine derives them from state.
- Scheduler / Night: `src/farmbench/engine/tick.ts#runTick` drives phase ticks; `src/farmbench/engine/agronomy.ts` runs the Night storage/spoilage sweep at phase `night`.
- Persistence and invariants: state is immutable-folded; `src/farmbench/engine/state/invariants.ts#assertStateInvariants` and `invariants-extra.ts` bound the relevant seams.
- Observation / ledger / NAV: `src/farmbench/engine/observe.ts#buildObservation` publishes the readout; `src/farmbench/engine/ledger.ts#postLedgerEntry` and `src/farmbench/engine/scoring.ts#computeNav` are the single cash and NAV authorities.

## Gaps and findings

Rotation interval remains a priced penalty rather than a hard block; the next-season plow is a persisted flag with a 0.85 stand-health factor, not a hard gate. See SB-03 for the provisional clamp profile.
