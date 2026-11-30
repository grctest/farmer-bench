# Stage 1 — Orientation (Crew-development farmer)

Current-source snapshot for stage 1. Verdict: **Partially functional**.

## Public surface and exact trace

- **Public tool/action:** get_hire_market (*), get_worker_performance (*), manage_workforce action=gaps (M/A/E), observation readiness view
- **Registration / availability / phase:** Read-only; employed-worker prerequisite for delegation views
- **Handler → engine mutation:** registry/labor.ts#get_hire_market and registry/workforce.ts gaps → observation readiness views
- **Scheduler / Night caller:** Night performance passes refresh rolling scores
- **Persisted state and invariants:** worker seams, specialties, spend limits, duties, rolling scores persisted
- **Observation / alert:** observation builds readiness view; enabling tools front-loaded
- **Ledger / NAV settlement:** no mutation at this stage
- **Exact source symbols:** tools/registry/labor.ts#get_hire_market; engine/observe.ts#buildObservation; engine/worker-performance.ts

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
- **Reachable:** opening state exposes worker reads.
- **Executed:** dispatcher routes to real read handlers.
- **Effective:** worker ids/roles/skills/certs/limits visible.
- **Observable and recoverable:** readiness view exposes scores; hire-market quote not bound (CW-04).
- **Settled and durable:** no cash movement.
- **Repeatable and economical:** repeatable reads; no season run.

## Findings touching this stage

- **CW-04 [Low]** Hire-market read and hire action share no quote id — see findings-and-fixes.md.

A helper, constant, state field, or notice without a live caller is not treated as an implemented loop; runtime success is not claimed without a dispatcher probe.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Partially functional — CW-04 remains open in current source. Current relevant symbols: `src/farmbench/engine/workforce.ts#MAX_SPEND_AUTHORITY_CENTS`, `src/farmbench/engine/delegation.ts#FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`. Historical stage analysis above is retained; no runtime probe was run.
