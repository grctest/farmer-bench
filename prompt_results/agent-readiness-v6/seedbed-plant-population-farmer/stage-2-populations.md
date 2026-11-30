# Stage 2 — Populations (Seedbed and plant-population farmer)

Current-source snapshot for stage 2. Verdict: **Partially functional**.

## Public surface and exact trace

- **Public tool/action:** get_seed_population_guide (*), plant_field (*) with seed_units/seedUnits and optional targetPopulationPerAcre/targetPopulation
- **Registration / availability / phase:** Night mutation blocked; population factor capped
- **Handler → engine mutation:** seed-populations.ts#seedRateSeedsPerAcre → crop-completion.ts#applyCropWorkOrderCompletion populationFactor
- **Scheduler / Night caller:** scheduler binds queued planting orders
- **Persisted state and invariants:** stand persists populationFactor/emergedPlantsPerAcre but no target (SP-01)
- **Observation / alert:** get_replant_advice derives independently of persisted target
- **Ledger / NAV settlement:** seed cost posts once on bound completion
- **Exact source symbols:** catalog/seed-populations.ts#seedRateSeedsPerAcre; engine/crop-completion.ts#applyCropWorkOrderCompletion

## Evidence matrix

| Gate | Current-source observation | Source symbol | Evidence class |
|---|---|---|---|
| Exposed | one provider-visible registration; generated schema admits handler keys/aliases | tools/registry.ts#TOOL_REGISTRY | source-verified |
| Reachable | active-domain/opening-state and phase predicates gate the tool | tools/availability.ts#availableToolsForState | source-verified |
| Executed | validateToolArgs/normalizeToolArgKeys/invokeTool reach a real handler | runner/dispatcher.ts | source-verified |
| Effective / settled | postLedgerEntry posts once; computeNav folds persisted state | engine/ledger.ts#postLedgerEntry; engine/scoring.ts#computeNav | source-verified |
| Invariants | assertStateInvariants runs at commit boundaries | engine/state/invariants.ts#assertStateInvariants | source-verified |

## Seven-gate classification

- **Exposed:** single guide and planting registrations.
- **Reachable:** seed inventory and field prerequisites apply.
- **Executed:** population factor capped at completion.
- **Effective:** population changes establishment; achieved target not observable (SP-01).
- **Observable and recoverable:** out-of-band warnings exist; no target readout.
- **Settled and durable:** inventory debit once.
- **Repeatable and economical:** repeatable; no season run.

## Findings touching this stage

- **SP-01 [Medium]** Target population is advisory and not observable as an achieved value — see findings-and-fixes.md.

A helper, constant, state field, or notice without a live caller is not treated as an implemented loop; runtime success is not claimed without a dispatcher probe.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Partially functional — SP-01 remains open in current source. Current relevant symbols: `src/farmbench/engine/phenology.ts#stageForStandGdd`, `src/farmbench/engine/phenology.ts#VERNALIZATION_REQUIRED_CHILLING_HOURS`, `src/farmbench/engine/phenology.ts#solarGddModifier`, `src/farmbench/engine/soil.ts#coverFractionForField`. Historical stage analysis above is retained; no runtime probe was run.
