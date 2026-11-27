# Stage 8 — Harvest timing (sugar_beet)

**Stage verdict:** Partially functional  
**Evidence class:** source-verified (direct file/symbol reads). No runtime probe was run; no dispatcher path was executed.

## Intent

Sep 20-Nov 15 harvest, 75% moisture, frost forecast changes the decision.

## Evidence matrix

| Claim | Evidence class | Exact source symbol | Live caller / path | Observed in source |
|---|---|---|---|---|
| Harvest window | source-verified | catalog/data/crops/sugar_beet.json:45-58 | cropCalendarWindow / withinPlantingWindow-style checks | 9/20-11/15 |
| Root moisture profile | source-verified | catalog/data/grain-handling.json sugar_beet root profile (75%) | harvestQualityOverlay | moisture_pct drives root grade |
| Frost exposure | source-verified | engine/crop-quality.ts#applyRootFrostExposure:422-476 | Night pass agronomy.ts:1606-1612 | unprotected root lots lose quantity and regrade |

## Complete trace

- Public tool/action and schema: see `src/farmbench/tools/registry.ts#TOOL_REGISTRY` (single ordered registry, `providerVisibleTools` filters placeholders) and `src/farmbench/tools/registry.ts#exportToolSchemas`.
- Registration and availability: `src/farmbench/tools/registry.ts#availableToolsForState` filters by phase, `available` predicate and active domain; no duplicate name is registered for the cited action.
- Dispatcher: `src/farmbench/runner/dispatcher.ts#invokeTool` validates/normalizes args (`validateToolArgs`/`normalizeToolArgKeys`) and routes to the registered `invoke` handler; no dispatcher path was executed in this audit.
- Handler -> engine mutation: cited handler calls the named pure engine helper below and returns a new `FarmState`; caller-supplied economics are ignored where the engine derives them from state.
- Scheduler / Night: `src/farmbench/engine/tick.ts#runTick` drives phase ticks; `src/farmbench/engine/agronomy.ts` runs the Night storage/spoilage sweep at phase `night`.
- Persistence and invariants: state is immutable-folded; `src/farmbench/engine/state/invariants.ts#assertStateInvariants` and `invariants-extra.ts` bound the relevant seams.
- Observation / ledger / NAV: `src/farmbench/engine/observe.ts#buildObservation` publishes the readout; `src/farmbench/engine/ledger.ts#postLedgerEntry` and `src/farmbench/engine/scoring.ts#computeNav` are the single cash and NAV authorities.

## Gaps and findings

Frost affects stored lots after harvest; a pre-harvest frost forecast gate on the booking decision was not found as a named helper.
