# Stage 1 — Orientation (Lime-and-pH farmer)

Current-source snapshot for stage 1. Verdict: **Fully functional**.

## Public surface and exact trace

- **Public tool/action:** get_field_status (*), get_soil_report/get_soil_status (*), get_nutrient_status (*)
- **Registration / availability / phase:** Read-only; stale-lime and pH reads from persisted field state
- **Handler → engine mutation:** observability/w3-read tools → soil.ts#phQualityFactor#nutrientSufficiency and soil-grading.ts#limeStaleStatus
- **Scheduler / Night caller:** Night field passes update soil state
- **Persisted state and invariants:** soil pH/class/nutrient pools/lime history persisted
- **Observation / alert:** field/nutrient status disclose pH and lime status
- **Ledger / NAV settlement:** no mutation
- **Exact source symbols:** engine/soil.ts; engine/soil-grading.ts#limeStaleStatus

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
- **Effective:** stale-lime/pH reads from persisted field state.
- **Observable and recoverable:** status discloses sufficiency and enabling tools.
- **Settled and durable:** no cash movement.
- **Repeatable and economical:** repeatable reads; no season run.

## Findings touching this stage

- No open or resolved finding is scoped to this stage.

A helper, constant, state field, or notice without a live caller is not treated as an implemented loop; runtime success is not claimed without a dispatcher probe.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional — no still-open finding in `findings-and-fixes.md` maps to this stage. Current relevant symbols: `src/farmbench/tools/registry-work-order-lime.ts#LIME_HOPPER_CAPACITY_KG`, `src/farmbench/tools/registry-work-order-lime.ts#LIME_PH_CEILING`, `src/farmbench/engine/soil.ts#coverFractionForField`. Historical stage analysis above is retained; no runtime probe was run.
