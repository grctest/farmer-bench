# Stage 4 — Outbreak (Biosecurity and reportable-disease farmer)

Current-source snapshot for stage 4. Verdict: **Partially functional**.

## Public surface and exact trace

- **Public tool/action:** manage_livestock action=report_disease/reportable_disease/disease_order (M/A/E); Night advanceHerdDisease / advanceAnimalsSeir
- **Registration / availability / phase:** Reportable-pathogen closed set; caller severity/duration validated
- **Handler → engine mutation:** registry-livestock-followups.ts report handlers → livestock-reportable.ts#orderStandstill; livestock-disease.ts#advanceHerdDisease; livestock-cohorts.ts#advanceAnimalsSeir
- **Scheduler / Night caller:** advanceHerdForTick and advanceHerdDetail run Night disease/seir passes
- **Persisted state and invariants:** herd.disease severity/days/quarantine and cohort infection persisted
- **Observation / alert:** herdDecisionProjection and named deadlines expose standstill
- **Ledger / NAV settlement:** mortality/write-down via livestock-value.ts#removeHeadAndValue
- **Exact source symbols:** engine/livestock-disease.ts#HERD_PATHOGENS#advanceHerdDisease; engine/livestock-cohorts.ts#advanceAnimalsSeir; engine/livestock-reportable.ts#REPORTABLE_PATHOGENS#orderStandstill

## Evidence matrix

| Gate | Current-source observation | Source symbol | Evidence class |
|---|---|---|---|
| Exposed | one provider-visible registration; generated schema admits handler keys/aliases | tools/registry.ts#TOOL_REGISTRY | source-verified |
| Reachable | active-domain/opening-state and phase predicates gate the tool | tools/availability.ts#availableToolsForState | source-verified |
| Executed | validateToolArgs/normalizeToolArgKeys/invokeTool reach a real handler | runner/dispatcher.ts | source-verified |
| Effective / settled | postLedgerEntry posts once; computeNav folds persisted state | engine/ledger.ts#postLedgerEntry; engine/scoring.ts#computeNav | source-verified |
| Invariants | assertStateInvariants runs at commit boundaries | engine/state/invariants.ts#assertStateInvariants | source-verified |

## Seven-gate classification

- **Exposed:** single reportable-action registration.
- **Reachable:** closed pathogen set; state-derived standstill.
- **Executed:** live outbreak distinct from caller order; real engine mutation.
- **Effective:** seeded infection, severity, quarantine and mortality change state.
- **Observable and recoverable:** standstill status and deadlines observable.
- **Settled and durable:** head/value write-down posts once; invariants hold.
- **Repeatable and economical:** recovery after quarantine works; no fixed-seed run.

## Findings touching this stage

- No open or resolved finding is scoped to this stage.

A helper, constant, state field, or notice without a live caller is not treated as an implemented loop; runtime success is not claimed without a dispatcher probe.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Partially functional — see the current-status gap in `findings-and-fixes.md`. Current relevant symbols: `src/farmbench/engine/livestock-cohorts.ts#MOVEMENT_RECORD_CAP`, `src/farmbench/engine/livestock-sale-gate.ts#procedureAdjustedSaleCents`. Historical stage analysis above is retained; no runtime probe was run.
