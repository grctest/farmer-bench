# Stage 2 — Prevention (Biosecurity and reportable-disease farmer)

Current-source snapshot for stage 2. Verdict: **Partially functional**.

## Public surface and exact trace

- **Public tool/action:** husbandry_task task=vaccinate (M/A/E), schedule_health_programme / run_herd_diagnostic (M/A/E), manage_predation (M/A/E) register/install/hygiene/dispose
- **Registration / availability / phase:** Livestock + predator-control domains; operator qualification gate
- **Handler → engine mutation:** herd-health.ts#herdHealthToolEntries and predation.ts#predationToolEntries → livestock-disease.ts#vaccinateHerd and predation.ts#installPredatorControl
- **Scheduler / Night caller:** advancePredationNight and Night disease passes via createLaborSystem
- **Persisted state and invariants:** disease/predation state; efficacy persisted through vaccineEfficacy
- **Observation / alert:** herdDecisionProjection and namedDeadlines surface due prevention work
- **Ledger / NAV settlement:** task cost posted once; no private immunity credit invented
- **Exact source symbols:** tools/registry/herd-health.ts#herdHealthToolEntries; tools/registry/predation.ts#predationToolEntries; engine/livestock-disease.ts#vaccinateHerd; engine/predation.ts#advancePredationNight

## Evidence matrix

| Gate | Current-source observation | Source symbol | Evidence class |
|---|---|---|---|
| Exposed | one provider-visible registration; generated schema admits handler keys/aliases | tools/registry.ts#TOOL_REGISTRY | source-verified |
| Reachable | active-domain/opening-state and phase predicates gate the tool | tools/availability.ts#availableToolsForState | source-verified |
| Executed | validateToolArgs/normalizeToolArgKeys/invokeTool reach a real handler | runner/dispatcher.ts | source-verified |
| Effective / settled | postLedgerEntry posts once; computeNav folds persisted state | engine/ledger.ts#postLedgerEntry; engine/scoring.ts#computeNav | source-verified |
| Invariants | assertStateInvariants runs at commit boundaries | engine/state/invariants.ts#assertStateInvariants | source-verified |

## Seven-gate classification

- **Exposed:** single registration per preventive action/alias.
- **Reachable:** livestock/predation domains and operator checks apply.
- **Executed:** handlers call real engine mutations; Night passes run.
- **Effective:** vaccine efficacy and barn hygiene move persisted risk.
- **Observable and recoverable:** status/alerts disclose due sessions and enabling tools.
- **Settled and durable:** costs settle once; invariants survive the tick.
- **Repeatable and economical:** second cycle works; guard paths reject unsafe input (source-derived).

## Findings touching this stage

- No open or resolved finding is scoped to this stage.

A helper, constant, state field, or notice without a live caller is not treated as an implemented loop; runtime success is not claimed without a dispatcher probe.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Partially functional — see the current-status gap in `findings-and-fixes.md`. Current relevant symbols: `src/farmbench/engine/livestock-cohorts.ts#MOVEMENT_RECORD_CAP`, `src/farmbench/engine/livestock-sale-gate.ts#procedureAdjustedSaleCents`. Historical stage analysis above is retained; no runtime probe was run.
