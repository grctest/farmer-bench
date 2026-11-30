# Stage 1 — Orientation (Herd-work-day farmer)

Current-source snapshot for stage 1. Verdict: **Partially functional**.

## Public surface and exact trace

- **Public tool/action:** manage_herd_work action=status (M/A/E), get_herd_status (*), get_welfare_report (*), track_condition (M/A/E)
- **Registration / availability / phase:** Livestock/herd-work domain; status read-only
- **Handler → engine mutation:** registry/herd-work.ts#invoke status → herd-work.ts session/fridge/vaccine reads
- **Scheduler / Night caller:** Read-only; Night herd-work pass updates fridge/efficacy
- **Persisted state and invariants:** state herdWork sessions, drenchResistance, fridge efficacy
- **Observation / alert:** status names next session; herdDecisionProjection adds due alerts
- **Ledger / NAV settlement:** none (read-only)
- **Exact source symbols:** tools/registry/herd-work.ts; engine/herd-work.ts; engine/observe.ts#buildObservation

## Evidence matrix

| Gate | Current-source observation | Source symbol | Evidence class |
|---|---|---|---|
| Exposed | one provider-visible registration; generated schema admits handler keys/aliases | tools/registry.ts#TOOL_REGISTRY | source-verified |
| Reachable | active-domain/opening-state and phase predicates gate the tool | tools/availability.ts#availableToolsForState | source-verified |
| Executed | validateToolArgs/normalizeToolArgKeys/invokeTool reach a real handler | runner/dispatcher.ts | source-verified |
| Effective / settled | postLedgerEntry posts once; computeNav folds persisted state | engine/ledger.ts#postLedgerEntry; engine/scoring.ts#computeNav | source-verified |
| Invariants | assertStateInvariants runs at commit boundaries | engine/state/invariants.ts#assertStateInvariants | source-verified |

## Seven-gate classification

- **Exposed:** single status registration and alias set.
- **Reachable:** opening herd exposes sessions.
- **Executed:** dispatcher routes status to real handler.
- **Effective:** status surfaces true weight/condition/fridge state.
- **Observable and recoverable:** status names next enabling action.
- **Settled and durable:** no cash/inventory mutation.
- **Repeatable and economical:** repeatable reads; no season run.

## Findings touching this stage

- No open or resolved finding is scoped to this stage.

A helper, constant, state field, or notice without a live caller is not treated as an implemented loop; runtime success is not claimed without a dispatcher probe.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Partially functional — see the current-status gap in `findings-and-fixes.md`. Current relevant symbols: `src/farmbench/engine/livestock-husbandry.ts#DISPOSAL_COMPOUND_DEADLINE_DAYS`, `src/farmbench/engine/livestock-breeding.ts#gestationLossProbability`, `src/farmbench/engine/livestock-sale-gate.ts#procedureAdjustedSaleCents`. Historical stage analysis above is retained; no runtime probe was run.
