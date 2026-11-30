# Stage 2 — Planting (Intercrop-grazing farmer)

Current-source snapshot for stage 2. Verdict: **Fully functional**.

## Public surface and exact trace

- **Public tool/action:** plant_intercrop (M/A/E) with fieldId/field_id and closed companionId/companion_id (clover/vetch/cereal_rye)
- **Registration / availability / phase:** One active companion per field; engine-priced seed; direct mutation, not a work order
- **Handler → engine mutation:** registry/intercropping.ts#plant_intercrop → intercropping.ts#plantIntercrop
- **Scheduler / Night caller:** No scheduler binding; competition applied through createAgronomySystem
- **Persisted state and invariants:** companion plantedYearIndex/Day and initial forage persisted
- **Observation / alert:** status discloses companion identity/age; prior-active rejection
- **Ledger / NAV settlement:** seed cost priced from engine, not caller
- **Exact source symbols:** engine/intercropping.ts#plantIntercrop#INTERCROP_PROFILES; engine/agronomy.ts#createAgronomySystem

## Evidence matrix

| Gate | Current-source observation | Source symbol | Evidence class |
|---|---|---|---|
| Exposed | one provider-visible registration; generated schema admits handler keys/aliases | tools/registry.ts#TOOL_REGISTRY | source-verified |
| Reachable | active-domain/opening-state and phase predicates gate the tool | tools/availability.ts#availableToolsForState | source-verified |
| Executed | validateToolArgs/normalizeToolArgKeys/invokeTool reach a real handler | runner/dispatcher.ts | source-verified |
| Effective / settled | postLedgerEntry posts once; computeNav folds persisted state | engine/ledger.ts#postLedgerEntry; engine/scoring.ts#computeNav | source-verified |
| Invariants | assertStateInvariants runs at commit boundaries | engine/state/invariants.ts#assertStateInvariants | source-verified |

## Seven-gate classification

- **Exposed:** single plant registration with aliases/closed ids.
- **Reachable:** field prerequisite applies.
- **Executed:** handler mutates field.intercrop directly.
- **Effective:** one active companion enforced; initial forage set.
- **Observable and recoverable:** rejection data names prior companion.
- **Settled and durable:** seed cost posts once.
- **Repeatable and economical:** replant after termination works; no season run.

## Findings touching this stage

- No open or resolved finding is scoped to this stage.

A helper, constant, state field, or notice without a live caller is not treated as an implemented loop; runtime success is not claimed without a dispatcher probe.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional — no still-open finding in `findings-and-fixes.md` maps to this stage. Current relevant symbols: `src/farmbench/engine/soil.ts#coverFractionForField`, `src/farmbench/engine/soil.ts#nitrateLeachingKgHa`, `src/farmbench/engine/agronomy.ts#etWaterQualityCounterfactual`, `src/farmbench/engine/soil.ts#runoffForField`. Historical stage analysis above is retained; no runtime probe was run.
