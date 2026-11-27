# Stage 6 — Planting calendar (sugar_beet)

**Stage verdict:** Fully functional (source)  
**Evidence class:** source-verified (direct file/symbol reads). No runtime probe was run; no dispatcher path was executed.

## Intent

Mar 25-Apr 30 window, day-130 deadline, 4 C gate, 0.7 void factor.

## Evidence matrix

| Claim | Evidence class | Exact source symbol | Live caller / path | Observed in source |
|---|---|---|---|---|
| Window and slope | source-verified | catalog/data/crops/sugar_beet.json:11-31; engine/timing-curves.ts#PLANTING_SLOPES:101-109 | plantingDateYieldFactor | early 0.002, late 0.008, optimum day 100 |
| Final planting and coverage | source-verified | timing-curves.ts#FINAL_PLANTING_DAYS:914, #finalPlantingCoverage:969, #FINAL_PLANTING_VOID_FACTOR:982 | insurance and planting paths | day 130, 0.7 void |
| Soil temperature gate | source-verified | timing-curves.ts#calibratedPlantingSoilTempGate:424 / #soilTemperatureGate:206 | planting booking gate | 4 C |

## Complete trace

- Public tool/action and schema: see `src/farmbench/tools/registry.ts#TOOL_REGISTRY` (single ordered registry, `providerVisibleTools` filters placeholders) and `src/farmbench/tools/registry.ts#exportToolSchemas`.
- Registration and availability: `src/farmbench/tools/registry.ts#availableToolsForState` filters by phase, `available` predicate and active domain; no duplicate name is registered for the cited action.
- Dispatcher: `src/farmbench/runner/dispatcher.ts#invokeTool` validates/normalizes args (`validateToolArgs`/`normalizeToolArgKeys`) and routes to the registered `invoke` handler; no dispatcher path was executed in this audit.
- Handler -> engine mutation: cited handler calls the named pure engine helper below and returns a new `FarmState`; caller-supplied economics are ignored where the engine derives them from state.
- Scheduler / Night: `src/farmbench/engine/tick.ts#runTick` drives phase ticks; `src/farmbench/engine/agronomy.ts` runs the Night storage/spoilage sweep at phase `night`.
- Persistence and invariants: state is immutable-folded; `src/farmbench/engine/state/invariants.ts#assertStateInvariants` and `invariants-extra.ts` bound the relevant seams.
- Observation / ledger / NAV: `src/farmbench/engine/observe.ts#buildObservation` publishes the readout; `src/farmbench/engine/ledger.ts#postLedgerEntry` and `src/farmbench/engine/scoring.ts#computeNav` are the single cash and NAV authorities.

## Gaps and findings

None material: all advertised constants are live. Runtime reaching of a replant path was not probed.
