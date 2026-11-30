# Stage 5 — Rosters (Crew-development farmer)

Current-source snapshot for stage 5. Verdict: **Fully functional**.

## Public surface and exact trace

- **Public tool/action:** manage_workforce (M/A/E) with roster/run_round/gaps
- **Registration / availability / phase:** StandingDuty invariants; owner-only Night attendance
- **Handler → engine mutation:** workforce.ts#setStandingDuty#advanceStandingDuties inside createLaborSystem#advanceDelegationNight
- **Scheduler / Night caller:** advanceStandingDuties materializes duties and seeded attendance Nightly
- **Persisted state and invariants:** duty completions deduplicated (CW-03 resolved)
- **Observation / alert:** overdue alerts and gaps view disclose next action
- **Ledger / NAV settlement:** roster labour cost settles through payroll once
- **Exact source symbols:** engine/workforce.ts#setStandingDuty#advanceStandingDuties#nextDutyCompletionId; engine/state/invariants-extra.ts#assertStandingDutiesState

## Evidence matrix

| Gate | Current-source observation | Source symbol | Evidence class |
|---|---|---|---|
| Exposed | one provider-visible registration; generated schema admits handler keys/aliases | tools/registry.ts#TOOL_REGISTRY | source-verified |
| Reachable | active-domain/opening-state and phase predicates gate the tool | tools/availability.ts#availableToolsForState | source-verified |
| Executed | validateToolArgs/normalizeToolArgKeys/invokeTool reach a real handler | runner/dispatcher.ts | source-verified |
| Effective / settled | postLedgerEntry posts once; computeNav folds persisted state | engine/ledger.ts#postLedgerEntry; engine/scoring.ts#computeNav | source-verified |
| Invariants | assertStateInvariants runs at commit boundaries | engine/state/invariants.ts#assertStateInvariants | source-verified |

## Seven-gate classification

- **Exposed:** single roster registration with aliases.
- **Reachable:** employed worker and duty prerequisites apply.
- **Executed:** Night pass materializes duties; dedup guard live.
- **Effective:** attendance and reliability scores change persisted state.
- **Observable and recoverable:** overdue alerts name next tool; retry deduplicated.
- **Settled and durable:** payroll posts once; invariants survive tick.
- **Repeatable and economical:** second round fails safely; no season run.

## Findings touching this stage

- **CW-03 [RESOLVED]** duty completions deduplicated — no longer reproduces.

A helper, constant, state field, or notice without a live caller is not treated as an implemented loop; runtime success is not claimed without a dispatcher probe.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional — no still-open finding in `findings-and-fixes.md` maps to this stage. Current relevant symbols: `src/farmbench/engine/workforce.ts#MAX_SPEND_AUTHORITY_CENTS`, `src/farmbench/engine/delegation.ts#FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`. Historical stage analysis above is retained; no runtime probe was run.
