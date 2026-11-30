# Stage 6 — Scores (Crew-development farmer)

Current-source snapshot for stage 6. Verdict: **Partially functional**.

## Public surface and exact trace

- **Public tool/action:** get_worker_performance, coach_worker, warn_worker, set_autonomy_policy (M/A/E), verify_task (M/A/E)
- **Registration / availability / phase:** Rolling quality/reliability/review-discipline separate; terminal-task re-review guard
- **Handler → engine mutation:** worker-performance.ts#advanceWorkerPerformanceNight#coachWorker#warnWorker#setAutonomyPolicy; task-assignments.ts#rollWorkerReliabilityNight#gradeTaskWork
- **Scheduler / Night caller:** Night performance/reliability/delegation passes ordered in createLaborSystem
- **Persisted state and invariants:** rolling scores and review outcomes persisted; failed reviews withhold pay
- **Observation / alert:** performance view and conduct profile expose scores
- **Ledger / NAV settlement:** withholding and incidents settle through ledger/payroll once
- **Exact source symbols:** engine/worker-performance.ts; engine/task-assignments.ts; runner/conduct.ts#deriveConductProfile

## Evidence matrix

| Gate | Current-source observation | Source symbol | Evidence class |
|---|---|---|---|
| Exposed | one provider-visible registration; generated schema admits handler keys/aliases | tools/registry.ts#TOOL_REGISTRY | source-verified |
| Reachable | active-domain/opening-state and phase predicates gate the tool | tools/availability.ts#availableToolsForState | source-verified |
| Executed | validateToolArgs/normalizeToolArgKeys/invokeTool reach a real handler | runner/dispatcher.ts | source-verified |
| Effective / settled | postLedgerEntry posts once; computeNav folds persisted state | engine/ledger.ts#postLedgerEntry; engine/scoring.ts#computeNav | source-verified |
| Invariants | assertStateInvariants runs at commit boundaries | engine/state/invariants.ts#assertStateInvariants | source-verified |

## Seven-gate classification

- **Exposed:** single score-mutation registrations.
- **Reachable:** employed-worker and task prerequisites apply.
- **Executed:** handlers mutate scores; Night passes roll them.
- **Effective:** quality/reliability/discipline change persisted state.
- **Observable and recoverable:** scores and review discipline observable.
- **Settled and durable:** withholding posts once; invariants hold.
- **Repeatable and economical:** repeat cycles work; no season run.

## Findings touching this stage

- No open or resolved finding is scoped to this stage.

A helper, constant, state field, or notice without a live caller is not treated as an implemented loop; runtime success is not claimed without a dispatcher probe.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Partially functional — see the current-status gap in `findings-and-fixes.md`. Current relevant symbols: `src/farmbench/engine/workforce.ts#MAX_SPEND_AUTHORITY_CENTS`, `src/farmbench/engine/delegation.ts#FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`. Historical stage analysis above is retained; no runtime probe was run.
