# Stage 5 — Early threats (Seedbed and plant-population farmer)

Current-source snapshot for stage 5. Verdict: **Fully functional**.

## Public surface and exact trace

- **Public tool/action:** createAgronomySystem, frostKillFactor, crustingEmergenceLossFraction, get_replant_advice, plant_field replant:true, terminate_crop
- **Registration / availability / phase:** Failed-stand gating and remaining-GDD feasibility
- **Handler → engine mutation:** timing-curves.ts#frostKillFactor#crustingEmergenceLossFraction#replantTriggered → agronomy.ts#createAgronomySystem
- **Scheduler / Night caller:** Night stand-loss gates run in field passes
- **Persisted state and invariants:** stand stage/population updated; legacy loam wrapper deprecated (SP-03 resolved)
- **Observation / alert:** replant advice and field status expose feasibility
- **Ledger / NAV settlement:** replant seed cost posts once when a valid replant order completes
- **Exact source symbols:** engine/timing-curves.ts#crustingEmergenceLossFraction#frostKillFactor#replantTriggered; engine/agronomy.ts#createAgronomySystem

## Evidence matrix

| Gate | Current-source observation | Source symbol | Evidence class |
|---|---|---|---|
| Exposed | one provider-visible registration; generated schema admits handler keys/aliases | tools/registry.ts#TOOL_REGISTRY | source-verified |
| Reachable | active-domain/opening-state and phase predicates gate the tool | tools/availability.ts#availableToolsForState | source-verified |
| Executed | validateToolArgs/normalizeToolArgKeys/invokeTool reach a real handler | runner/dispatcher.ts | source-verified |
| Effective / settled | postLedgerEntry posts once; computeNav folds persisted state | engine/ledger.ts#postLedgerEntry; engine/scoring.ts#computeNav | source-verified |
| Invariants | assertStateInvariants runs at commit boundaries | engine/state/invariants.ts#assertStateInvariants | source-verified |

## Seven-gate classification

- **Exposed:** single replant/terminate registrations where applicable.
- **Reachable:** failed stand and GDD prerequisites apply.
- **Executed:** handlers mutate stand on valid replant.
- **Effective:** frost/crusting losses applied to persisted stand.
- **Observable and recoverable:** replant advice names next tool.
- **Settled and durable:** cost posts once; no double completion.
- **Repeatable and economical:** recovery via terminate/replant; no season run.

## Findings touching this stage

- **SP-03 [RESOLVED]** legacy loam crusting wrapper marked deprecated — no longer reproduces.

A helper, constant, state field, or notice without a live caller is not treated as an implemented loop; runtime success is not claimed without a dispatcher probe.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional — no still-open finding in `findings-and-fixes.md` maps to this stage. Current relevant symbols: `src/farmbench/engine/phenology.ts#stageForStandGdd`, `src/farmbench/engine/phenology.ts#VERNALIZATION_REQUIRED_CHILLING_HOURS`, `src/farmbench/engine/phenology.ts#solarGddModifier`, `src/farmbench/engine/soil.ts#coverFractionForField`. Historical stage analysis above is retained; no runtime probe was run.
