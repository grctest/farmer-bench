# Stage 6 — Depopulation (Biosecurity and reportable-disease farmer)

Current-source snapshot for stage 6. Verdict: **Partially functional**.

## Public surface and exact trace

- **Public tool/action:** manage_livestock action=depopulate/depopulation/depopulation_order (M/A/E) with head/headCount and reason
- **Registration / availability / phase:** Requires depopulationPlan authorization; caller indemnityRate rejected
- **Handler → engine mutation:** followups handler → livestock-reportable.ts#depopulationPlan#DEPOPULATION_INDEMNITY_RATE
- **Scheduler / Night caller:** Settlement posts government payment once; no Night dependency
- **Persisted state and invariants:** remaining head/value removed via livestock-value.ts#removeHeadAndValue; disposal may remain
- **Observation / alert:** notices and cash/payment result disclosed
- **Ledger / NAV settlement:** indemnity at fixed rate posted once to cash/government account
- **Exact source symbols:** engine/livestock-reportable.ts#depopulationPlan#DEPOPULATION_INDEMNITY_RATE; engine/livestock-value.ts#removeHeadAndValue

## Evidence matrix

| Gate | Current-source observation | Source symbol | Evidence class |
|---|---|---|---|
| Exposed | one provider-visible registration; generated schema admits handler keys/aliases | tools/registry.ts#TOOL_REGISTRY | source-verified |
| Reachable | active-domain/opening-state and phase predicates gate the tool | tools/availability.ts#availableToolsForState | source-verified |
| Executed | validateToolArgs/normalizeToolArgKeys/invokeTool reach a real handler | runner/dispatcher.ts | source-verified |
| Effective / settled | postLedgerEntry posts once; computeNav folds persisted state | engine/ledger.ts#postLedgerEntry; engine/scoring.ts#computeNav | source-verified |
| Invariants | assertStateInvariants runs at commit boundaries | engine/state/invariants.ts#assertStateInvariants | source-verified |

## Seven-gate classification

- **Exposed:** single depopulate registration with aliases.
- **Reachable:** plan authorization and integer head prerequisites apply.
- **Executed:** handler calls real engine mutation with bounded reason/head.
- **Effective:** remaining value/head removed; no caller rate honored.
- **Observable and recoverable:** notices name disposal obligation.
- **Settled and durable:** cash posting once; invariants/survive snapshot.
- **Repeatable and economical:** one-time completion; second call fails safely (source-derived).

## Findings touching this stage

- No open or resolved finding is scoped to this stage.

A helper, constant, state field, or notice without a live caller is not treated as an implemented loop; runtime success is not claimed without a dispatcher probe.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Partially functional — see the current-status gap in `findings-and-fixes.md`. Current relevant symbols: `src/farmbench/engine/livestock-cohorts.ts#MOVEMENT_RECORD_CAP`, `src/farmbench/engine/livestock-sale-gate.ts#procedureAdjustedSaleCents`. Historical stage analysis above is retained; no runtime probe was run.
