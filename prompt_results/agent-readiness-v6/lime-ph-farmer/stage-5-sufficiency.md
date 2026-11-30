# Stage 5 — Sufficiency (Lime-and-pH farmer)

Current-source snapshot for stage 5. Verdict: **Fully functional**.

## Public surface and exact trace

- **Public tool/action:** phQualityFactor, nutrientSufficiency through createAgronomySystem; get_nutrient_status and get_field_status
- **Registration / availability / phase:** Quality channel from persisted soil, not a recommendation response
- **Handler → engine mutation:** soil.ts#phQualityFactor#nutrientSufficiency → agronomy.ts#createAgronomySystem
- **Scheduler / Night caller:** Night growth/yield passes consume sufficiency
- **Persisted state and invariants:** soil and production state persist sufficiency gains
- **Observation / alert:** nutrient/field status disclose sufficiency
- **Ledger / NAV settlement:** yield effect priced at harvest, not as a private credit
- **Exact source symbols:** engine/soil.ts#phQualityFactor#nutrientSufficiency; engine/agronomy.ts#createAgronomySystem

## Evidence matrix

| Gate | Current-source observation | Source symbol | Evidence class |
|---|---|---|---|
| Exposed | one provider-visible registration; generated schema admits handler keys/aliases | tools/registry.ts#TOOL_REGISTRY | source-verified |
| Reachable | active-domain/opening-state and phase predicates gate the tool | tools/availability.ts#availableToolsForState | source-verified |
| Executed | validateToolArgs/normalizeToolArgKeys/invokeTool reach a real handler | runner/dispatcher.ts | source-verified |
| Effective / settled | postLedgerEntry posts once; computeNav folds persisted state | engine/ledger.ts#postLedgerEntry; engine/scoring.ts#computeNav | source-verified |
| Invariants | assertStateInvariants runs at commit boundaries | engine/state/invariants.ts#assertStateInvariants | source-verified |

## Seven-gate classification

- **Exposed:** read helpers single-sourced.
- **Reachable:** opening fields expose reads.
- **Executed:** agronomy consumes persisted soil truth.
- **Effective:** pH change alters production, not just response text.
- **Observable and recoverable:** sufficiency observable.
- **Settled and durable:** no direct cash at read stage.
- **Repeatable and economical:** repeatable; no season run.

## Findings touching this stage

- No open or resolved finding is scoped to this stage.

A helper, constant, state field, or notice without a live caller is not treated as an implemented loop; runtime success is not claimed without a dispatcher probe.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional — no still-open finding in `findings-and-fixes.md` maps to this stage. Current relevant symbols: `src/farmbench/tools/registry-work-order-lime.ts#LIME_HOPPER_CAPACITY_KG`, `src/farmbench/tools/registry-work-order-lime.ts#LIME_PH_CEILING`, `src/farmbench/engine/soil.ts#coverFractionForField`. Historical stage analysis above is retained; no runtime probe was run.
