# Stage 1 — Orientation (Intercrop-grazing farmer)

Current-source snapshot for stage 1. Verdict: **Partially functional**.

## Public surface and exact trace

- **Public tool/action:** get_intercrop_status (*), get_field_status (*), get_herd_status (*)
- **Registration / availability / phase:** Read-only; alerts name plant/graze/terminate at observation layer
- **Handler → engine mutation:** registry/intercropping.ts status → intercropping.ts#intercropAlerts; observe-alerts.ts#fieldDecisionProjection#salesAlertEnablingTool
- **Scheduler / Night caller:** Night herd/field passes update companion/herd state
- **Persisted state and invariants:** companion identity/age/forage/grazing history/rest persisted
- **Observation / alert:** cover_ready alert names terminate_intercrop; status count-only (L-60-1r)
- **Ledger / NAV settlement:** no mutation at this stage
- **Exact source symbols:** tools/registry/intercropping.ts#intercroppingToolEntries; engine/observe-alerts.ts#salesAlertEnablingTool; engine/observe-views.ts

## Evidence matrix

| Gate | Current-source observation | Source symbol | Evidence class |
|---|---|---|---|
| Exposed | one provider-visible registration; generated schema admits handler keys/aliases | tools/registry.ts#TOOL_REGISTRY | source-verified |
| Reachable | active-domain/opening-state and phase predicates gate the tool | tools/availability.ts#availableToolsForState | source-verified |
| Executed | validateToolArgs/normalizeToolArgKeys/invokeTool reach a real handler | runner/dispatcher.ts | source-verified |
| Effective / settled | postLedgerEntry posts once; computeNav folds persisted state | engine/ledger.ts#postLedgerEntry; engine/scoring.ts#computeNav | source-verified |
| Invariants | assertStateInvariants runs at commit boundaries | engine/state/invariants.ts#assertStateInvariants | source-verified |

## Seven-gate classification

- **Exposed:** single status registration.
- **Reachable:** opening fields/herd expose reads.
- **Executed:** dispatcher routes to real read handlers.
- **Effective:** companion/herd truth from persisted state.
- **Observable and recoverable:** enabling tool at observation layer; count-only in get_intercrop_status (L-60-1r).
- **Settled and durable:** no cash movement.
- **Repeatable and economical:** repeatable reads; no season run.

## Findings touching this stage

- **L-60-1r [Low]** get_intercrop_status still publishes only an alert count — see findings-and-fixes.md.
- **M-60-1 [RESOLVED]** observation enabling tools added (residual L-60-1r) — no longer reproduces.

A helper, constant, state field, or notice without a live caller is not treated as an implemented loop; runtime success is not claimed without a dispatcher probe.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Partially functional — L-60-1r remains open in current source. Current relevant symbols: `src/farmbench/engine/soil.ts#coverFractionForField`, `src/farmbench/engine/soil.ts#nitrateLeachingKgHa`, `src/farmbench/engine/agronomy.ts#etWaterQualityCounterfactual`, `src/farmbench/engine/soil.ts#runoffForField`. Historical stage analysis above is retained; no runtime probe was run.
