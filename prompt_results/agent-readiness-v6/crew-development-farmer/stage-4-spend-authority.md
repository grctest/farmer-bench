# Stage 4 — Spend authority (Crew-development farmer)

Current-source snapshot for stage 4. Verdict: **Partially functional**.

## Public surface and exact trace

- **Public tool/action:** manage_workforce action=spend_limit (M/A/E), delegate_work_order (M/A/E) for APPROVAL_REQUIRED
- **Registration / availability / phase:** withinSpendAuthority checked at delegation and activation; no public approval tool
- **Handler → engine mutation:** registry/workforce.ts spend_limit → workforce.ts#setSpendLimit; engine/delegation.ts#delegateWorkOrder#advanceDelegationNight
- **Scheduler / Night caller:** activation rechecks withinSpendAuthority against acres/cost units
- **Persisted state and invariants:** spendLimitCents on worker seam; unbounded (CW-01)
- **Observation / alert:** delegation result and alerts disclose approval requirement
- **Ledger / NAV settlement:** no cash posting at limit set; payroll settlement separate
- **Exact source symbols:** engine/workforce.ts#setSpendLimit#withinSpendAuthority; engine/delegation.ts#delegateWorkOrder; engine/scheduler/index.ts

## Evidence matrix

| Gate | Current-source observation | Source symbol | Evidence class |
|---|---|---|---|
| Exposed | one provider-visible registration; generated schema admits handler keys/aliases | tools/registry.ts#TOOL_REGISTRY | source-verified |
| Reachable | active-domain/opening-state and phase predicates gate the tool | tools/availability.ts#availableToolsForState | source-verified |
| Executed | validateToolArgs/normalizeToolArgKeys/invokeTool reach a real handler | runner/dispatcher.ts | source-verified |
| Effective / settled | postLedgerEntry posts once; computeNav folds persisted state | engine/ledger.ts#postLedgerEntry; engine/scoring.ts#computeNav | source-verified |
| Invariants | assertStateInvariants runs at commit boundaries | engine/state/invariants.ts#assertStateInvariants | source-verified |

## Seven-gate classification

- **Exposed:** single spend_limit and delegation registration.
- **Reachable:** employed/manager prerequisite applies.
- **Executed:** handler writes seam; engine delegation checks limit.
- **Effective:** limit honored at activation; no cap or owner check (CW-01).
- **Observable and recoverable:** APPROVAL_REQUIRED disclosed; recovery state-based.
- **Settled and durable:** settlement uses persisted limit.
- **Repeatable and economical:** over-limit work fails safely; no season run.

## Findings touching this stage

- **CW-01 [Medium]** setSpendLimit accepts any finite non-negative limit with no bound or owner check — see findings-and-fixes.md.

A helper, constant, state field, or notice without a live caller is not treated as an implemented loop; runtime success is not claimed without a dispatcher probe.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Partially functional — CW-01 remains open in current source. Current relevant symbols: `src/farmbench/engine/workforce.ts#MAX_SPEND_AUTHORITY_CENTS`, `src/farmbench/engine/delegation.ts#FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`. Historical stage analysis above is retained; no runtime probe was run.
