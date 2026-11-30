# Stage 1 — Orientation (Seedbed and plant-population farmer)

Current-source snapshot for stage 1. Verdict: **Fully functional**.

## Public surface and exact trace

- **Public tool/action:** get_field_status (*), get_soil_status/get_soil_report (*), get_replant_advice (*)
- **Registration / availability / phase:** Read-only; blocked fields name enabling operation
- **Handler → engine mutation:** observability/w3-read tools → soil.ts#isTrafficable#soilTrafficabilityReason and stand reads
- **Scheduler / Night caller:** Night field passes update moisture/trafficability
- **Persisted state and invariants:** field texture/WFPS/stand/lime/compaction persisted
- **Observation / alert:** field status names enabling operation; replant advice read separately
- **Ledger / NAV settlement:** no mutation
- **Exact source symbols:** tools/registry/observability.ts#observabilityToolEntries; tools/registry/w3-read-tools.ts#w3ReadToolEntries; engine/soil.ts

## Evidence matrix

| Gate | Current-source observation | Source symbol | Evidence class |
|---|---|---|---|
| Exposed | one provider-visible registration; generated schema admits handler keys/aliases | tools/registry.ts#TOOL_REGISTRY | source-verified |
| Reachable | active-domain/opening-state and phase predicates gate the tool | tools/availability.ts#availableToolsForState | source-verified |
| Executed | validateToolArgs/normalizeToolArgKeys/invokeTool reach a real handler | runner/dispatcher.ts | source-verified |
| Effective / settled | postLedgerEntry posts once; computeNav folds persisted state | engine/ledger.ts#postLedgerEntry; engine/scoring.ts#computeNav | source-verified |
| Invariants | assertStateInvariants runs at commit boundaries | engine/state/invariants.ts#assertStateInvariants | source-verified |

## Seven-gate classification

- **Exposed:** single read registrations.
- **Reachable:** opening fields expose reads.
- **Executed:** dispatcher routes to real read handlers.
- **Effective:** trafficability and stand state disclosed from persisted truth.
- **Observable and recoverable:** blocked fields name the enabling tool.
- **Settled and durable:** no cash movement.
- **Repeatable and economical:** repeatable reads; no season run.

## Findings touching this stage

- No open or resolved finding is scoped to this stage.

A helper, constant, state field, or notice without a live caller is not treated as an implemented loop; runtime success is not claimed without a dispatcher probe.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional — no still-open finding in `findings-and-fixes.md` maps to this stage. Current relevant symbols: `src/farmbench/engine/phenology.ts#stageForStandGdd`, `src/farmbench/engine/phenology.ts#VERNALIZATION_REQUIRED_CHILLING_HOURS`, `src/farmbench/engine/phenology.ts#solarGddModifier`, `src/farmbench/engine/soil.ts#coverFractionForField`. Historical stage analysis above is retained; no runtime probe was run.
