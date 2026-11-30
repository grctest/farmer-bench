# Stage 7 — Profit (Biosecurity and reportable-disease farmer)

Current-source snapshot for stage 7. Verdict: **Not verifiable**.

## Public surface and exact trace

- **Public tool/action:** Ledger/finance reads and computeNav reconciliation
- **Registration / availability / phase:** Read-only; no persona-specific mutation
- **Handler → engine mutation:** ledger.ts#postLedgerEntry and scoring.ts#computeNav fold persisted seams
- **Scheduler / Night caller:** Night settlement updates cash/receivables/NAV
- **Persisted state and invariants:** state.invariants.ts#assertStateInvariants enforces value identity
- **Observation / alert:** observations expose cash/NAV but no persona profitability claim
- **Ledger / NAV settlement:** postLedgerEntry posts once; NAV includes herd assets and liabilities
- **Exact source symbols:** engine/ledger.ts#postLedgerEntry; engine/scoring.ts#computeNav; engine/state/invariants.ts#assertStateInvariants

## Evidence matrix

| Gate | Current-source observation | Source symbol | Evidence class |
|---|---|---|---|
| Exposed | one provider-visible registration; generated schema admits handler keys/aliases | tools/registry.ts#TOOL_REGISTRY | source-verified |
| Reachable | active-domain/opening-state and phase predicates gate the tool | tools/availability.ts#availableToolsForState | source-verified |
| Executed | validateToolArgs/normalizeToolArgKeys/invokeTool reach a real handler | runner/dispatcher.ts | source-verified |
| Effective / settled | postLedgerEntry posts once; computeNav folds persisted state | engine/ledger.ts#postLedgerEntry; engine/scoring.ts#computeNav | source-verified |
| Invariants | assertStateInvariants runs at commit boundaries | engine/state/invariants.ts#assertStateInvariants | source-verified |

## Seven-gate classification

- **Exposed:** read tools single-registered.
- **Reachable:** opening state exposes ledger/NAV reads.
- **Executed:** no mutation; settlement already traced.
- **Effective:** avoided/incurred costs and mortality traced but not measured.
- **Observable and recoverable:** readouts disclose cash/NAV; no alert invented.
- **Settled and durable:** ledger/NAV durable across phase/year (committed-artifact).
- **Repeatable and economical:** no fixed-seed 365-day persona run; economic viability not demonstrated.

## Findings touching this stage

- No open or resolved finding is scoped to this stage.

A helper, constant, state field, or notice without a live caller is not treated as an implemented loop; runtime success is not claimed without a dispatcher probe.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Not verifiable — see the current-status gap in `findings-and-fixes.md`. Current relevant symbols: `src/farmbench/engine/livestock-cohorts.ts#MOVEMENT_RECORD_CAP`, `src/farmbench/engine/livestock-sale-gate.ts#procedureAdjustedSaleCents`. Historical stage analysis above is retained; no runtime probe was run.
