# Stage 1 — Orientation (Biosecurity and reportable-disease farmer)

Current-source snapshot for stage 1. Verdict: **Partially functional**.

## Public surface and exact trace

- **Public tool/action:** get_herd_status (*), get_livestock_movements (*), manage_livestock inspect/standstill_status/standstill (M/A/E)
- **Registration / availability / phase:** Livestock domain; active opening herd(s); no standstill phase lock
- **Handler → engine mutation:** registry-livestock.ts#livestockToolEntries → inspect/standstill handlers read persisted disease/quarantine/treatments
- **Scheduler / Night caller:** Read-only; Night disease ticks update the same fields
- **Persisted state and invariants:** state.livestock[].disease/movements/treatments; safe-integer invariants
- **Observation / alert:** observe.ts#buildObservation and observe-alerts.ts#herdDecisionProjection name next containment action
- **Ledger / NAV settlement:** None (read-only)
- **Exact source symbols:** tools/livestock/livestock.ts#livestockToolEntries; engine/observe.ts#buildObservation; engine/observe-alerts.ts#herdDecisionProjection

## Evidence matrix

| Gate | Current-source observation | Source symbol | Evidence class |
|---|---|---|---|
| Exposed | one provider-visible registration; generated schema admits handler keys/aliases | tools/registry.ts#TOOL_REGISTRY | source-verified |
| Reachable | active-domain/opening-state and phase predicates gate the tool | tools/availability.ts#availableToolsForState | source-verified |
| Executed | validateToolArgs/normalizeToolArgKeys/invokeTool reach a real handler | runner/dispatcher.ts | source-verified |
| Effective / settled | postLedgerEntry posts once; computeNav folds persisted state | engine/ledger.ts#postLedgerEntry; engine/scoring.ts#computeNav | source-verified |
| Invariants | assertStateInvariants runs at commit boundaries | engine/state/invariants.ts#assertStateInvariants | source-verified |

## Seven-gate classification

- **Exposed:** single provider-visible registration admits inspect/standstill aliases.
- **Reachable:** opening herd and livestock domain expose reads.
- **Executed:** dispatcher routes to real handlers.
- **Effective:** orientation surfaces persisted disease/quarantine/withdrawal truth.
- **Observable and recoverable:** status tools and enabling tools name next action.
- **Settled and durable:** no cash/inventory mutation at this stage.
- **Repeatable and economical:** repeatable reads; no season run.

## Findings touching this stage

- No open or resolved finding is scoped to this stage.

A helper, constant, state field, or notice without a live caller is not treated as an implemented loop; runtime success is not claimed without a dispatcher probe.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Partially functional — see the current-status gap in `findings-and-fixes.md`. Current relevant symbols: `src/farmbench/engine/livestock-cohorts.ts#MOVEMENT_RECORD_CAP`, `src/farmbench/engine/livestock-sale-gate.ts#procedureAdjustedSaleCents`. Historical stage analysis above is retained; no runtime probe was run.
