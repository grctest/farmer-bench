# Stage 11 — Storage, rot and spoilage-to-price (sugar_beet)

**Stage verdict:** Fully functional (source)  
**Evidence class:** source-verified (direct file/symbol reads). No runtime probe was run; no dispatcher path was executed.

## Intent

10-30 day clamp, warm/wet/frozen rot, spoilage reaches price.

## Evidence matrix

| Claim | Evidence class | Exact source symbol | Live caller / path | Observed in source |
|---|---|---|---|---|
| Clamp window | source-verified | crop-quality.ts#rootHoldingDays:342-350 / #rootHoldingWindowStatus:353-377 / #rootHoldingAlerts:380-405 | Night sweep | 240-720h profile -> 20 days |
| Condition rot and sucrose decay | source-verified | crop-quality.ts#ROOT_CLAMP_CONDITION_LOSS_MULTIPLIER:253-260 and #advanceStoredCropQuality:1231-1267 | agronomy.ts:1599 | warm 1.8/wet 2.4/frozen 3; grade and value factor move |
| Grain-only helpers not misapplied | source-verified | engine/storage-logistics.ts#binMixingSpoilageShare / engine/drying.ts safe moisture | root class branch in advanceStoredCropQuality | root path uses clamp not bin logic |

## Complete trace

- Public tool/action and schema: see `src/farmbench/tools/registry.ts#TOOL_REGISTRY` (single ordered registry, `providerVisibleTools` filters placeholders) and `src/farmbench/tools/registry.ts#exportToolSchemas`.
- Registration and availability: `src/farmbench/tools/registry.ts#availableToolsForState` filters by phase, `available` predicate and active domain; no duplicate name is registered for the cited action.
- Dispatcher: `src/farmbench/runner/dispatcher.ts#invokeTool` validates/normalizes args (`validateToolArgs`/`normalizeToolArgKeys`) and routes to the registered `invoke` handler; no dispatcher path was executed in this audit.
- Handler -> engine mutation: cited handler calls the named pure engine helper below and returns a new `FarmState`; caller-supplied economics are ignored where the engine derives them from state.
- Scheduler / Night: `src/farmbench/engine/tick.ts#runTick` drives phase ticks; `src/farmbench/engine/agronomy.ts` runs the Night storage/spoilage sweep at phase `night`.
- Persistence and invariants: state is immutable-folded; `src/farmbench/engine/state/invariants.ts#assertStateInvariants` and `invariants-extra.ts` bound the relevant seams.
- Observation / ledger / NAV: `src/farmbench/engine/observe.ts#buildObservation` publishes the readout; `src/farmbench/engine/ledger.ts#postLedgerEntry` and `src/farmbench/engine/scoring.ts#computeNav` are the single cash and NAV authorities.

## Gaps and findings

SB-03: silent 14-day fallback if the catalog root profile is absent.
