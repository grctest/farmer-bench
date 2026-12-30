# 01 — Orientation

**Verdict: Fully functional (source-verified; runtime not re-probed).**

Goal: an agent can see worker ids, roles, skills, certifications, spend limits, duties, quality, reliability and review discipline without hidden-state lookups, and can orient from read-only tools in any phase.

## Public surface traced

| Tool / action | Phase | Registration | Availability predicate | Handler | Read model |
|---|---|---|---|---|---|
| `get_hire_market` | `*` | `src/farmbench/tools/registry/labor.ts#laborToolEntries` (order 47.2) | none (phase `*`, read-only) | inline invoke → `hireMarketPoolSize` / `hireMarketCandidate` / `hiringCostCents` | candidate `index`, `skill`, `reliabilityScore`, `wageAskCents`, `hiringCostCents`; `poolSize`, `surgeMultiplier`, `weekIndex` |
| `get_worker_performance` | `*` | `src/farmbench/tools/registry/labor-performance.ts#laborPerformanceToolEntries` (order 49.54) | none (read-only) | `workerPerformanceReport`, `delegationQuality`, `failedReviewWithholdingCents`, `injuryRiskFor` | score/tier/morale band/resignation risk/tasks/coaching/warning/rework/incident/reliability; `delegationQuality`; `reviewThreshold`, `autoVerify`; `failedReviewTaskIds`; `reviewWithheldCents` |
| `manage_workforce action=gaps` | `M/A/E` | `src/farmbench/tools/registry/workforce.ts#workforceToolEntries` (order 98.1) | none (phase only) | `standingDutiesFor`, `standingDutyAlerts` | duty id/task/assignees/interval/lastDoneDay, completion count, overdue ids |
| `get_action_capacity` | `*` | `src/farmbench/tools/registry/scheduler.ts#schedulerToolEntries` | none | `dutyHoursReservedForState`, `choreHoursByOperatorForState`, `ownerHoursForState` | `crewHours`, `dutyHoursReserved`, `choreHoursReserved`, `schedulableCrew`, `bindableCrew` |
| `get_org_chart` / `get_task_queue` / `get_delegation_status` | `*` | `src/farmbench/tools/registry/delegation.ts#delegationToolEntries` | none (read-only) | `orgChart`, `delegationView` | supervisor tree, task lifecycle triples (id, kind, status, managerId, reviewState) |
| observation `readiness` view | via `get_observation` | `src/farmbench/engine/observe.ts#buildObservation` | build always | `observe-views.ts` crew builder (≈7045–7250) | per hand: `workerId`, `role`, `skill`, `fatigue`, `certifications`, `certAttempts`, `nextAttemptDay`, `certExamPassProbabilities`, `spendLimitCents`, `specialty`, `stockChoresQualified`, `qualifiedOperations`, `performance`, `resignationRisk`, `morale`, `dutyCount`, `overdueDutyIds`, `standingDuties` (with `dueDay` + `enablingTool`), `dutyStatus`, `managerId`, `directReports`, `reviewThreshold`, `autoVerify`, `taskReviewScore`, `ppeEligible/ppeFactor`, `noShowProb`, `hourlyWageCents`, `shiftHours`, `hoursUsedToday` |

## Trace

- **Exposed.** Each tool has exactly one `TOOL_REGISTRY` entry; `TOOL_BY_NAME` is a frozen index that throws on duplicate registration (`src/farmbench/tools/registry.ts`), and no duplicate names were found for these entries (verified by exporting the schema table: each name appears once). Phases match the prompt: `get_hire_market`/`get_worker_performance` are `*`; `manage_workforce` is `M/A/E`. None is a placeholder (`placeholder` flag absent), so `providerVisibleTools` admits them.
- **Reachable.** None of these four read paths carries a `prerequisite` or `available` predicate, so they are callable on the opening state (domains `farm`, `livestock`, `machinery`, `storage`, day 1 morning). The observation `readiness` view is built unconditionally by `buildObservation`.
- **Executed.** Read-only handlers project engine helpers; no state edit, no caller-supplied economics: `get_hire_market` ignores a caller `seasonPhase` and derives it from `onboardingPhaseForDay(state.clock.day)` (`ignoredArgs` echo).
- **Effective.** `certifications`, `specialty`, `spendLimitCents`, `duty*`, `performance`, `resignationRisk`, `delegationQualityPct` are all read straight from persisted seams (`state.workerSeams`, `state.extendedSystems.standingDuties`, `state.taskAssignments`, `state.labour.workers`). `qualifiedOperations` is computed live by `operatorQualifiedForOperation`, so it matches dispatch rather than a second rule set.
- **Observable and recoverable.** `reviewBacklog` lists critical unreviewed task ids; `overdueDutyIds` and `standingDuties[].enablingTool` point at `manage_workforce`; `failedReviewTaskIds` carries `enablingTool: 'verify_task'`; capacity publishes `dutyHoursReserved` before the agent books more.
- **Settled and durable.** Worker seams are persisted on `FarmState` and validated by `assertWorkerSeams`-family checks (`src/farmbench/engine/state/invariants-foundation.ts` — `reliabilityScore`/`performanceScore` in `[0,1]`, non-negative counters) and `assertStandingDutiesState` (`invariants-extra.ts`, registered in `invariants.ts` as domain `standing duties`).
- **Repeatable.** Pure reads; no idempotency surface.

## Evidence matrix

| Claim | Symbol | Evidence class |
|---|---|---|
| Hire market is seeded and readable in every phase | `laborToolEntries` order 47.2, `hireMarketPoolSize`, `hireMarketCandidate` | source-verified |
| Worker performance separates quality / reliability / review discipline | `worker-performance.ts#performanceScore`, `delegationQuality`, `task-assignments.ts#reliabilityScoreFor` | source-verified |
| Roster gaps and overdue duties are visible | `workforce.ts#standingDutiesFor`, `standingDutyAlerts` | source-verified |
| Observation readiness exposes specialty, certs, spend limit, duties | `observe-views.ts` crew builder; `observe.ts#CrewReadinessObservation` | source-verified |
| No hidden-state lookup needed for identity/role/skill | `src/farmbench/tools/registry.ts#availableToolsForState` (no prerequisite) | source-verified |

## Verification

No stage blockers. Anchor table: [verification.md](verification.md).

