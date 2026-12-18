# Stage 8 — Performance, coaching and autonomy

**Question:** Does performance feed `reliabilityScoreFor` and skill progression, does coaching raise skill measurably, does the operator execute within standing-duty/work-order autonomy, is a performance score and next enabling action visible, and does a high-skill operator avoid losses a low-skill one incurs?

## Evidence matrix

| Check | Evidence (file / symbol) | Class |
|---|---|---|
| Rolling work quality | `worker-performance.ts#performanceScore` (53), `#advanceWorkerPerformanceNight` scored from `workQuality` at Night; reliability is separate (`task-assignments.ts#reliabilityScoreFor`, 419) | source-verified |
| Coaching / warnings | `worker-performance.ts#coachWorker` (139) / `#warnWorker` (170) move `performanceScore` by `FEEDBACK_SCORE_STEP`; `train_worker` (`labour-management.ts#trainWorker`, 508) raises skill +0.1 | source-verified |
| Autonomy policy | `#setAutonomyPolicy` (198) for foremen; `delegation.ts#advanceDelegationNight` consults `reviewThreshold`/`autoVerify`; `ORG_OWNER_ID` default | source-verified |
| Performance read and next action | `get_worker_performance` (`laborPerformanceToolEntries`), `CrewReadinessObservation.performance`, `assertOpportunityRelevanceCoverage` opportunity list | source-verified |
| Skill/fatigue modulates harvest value | `workforce.ts#workerSkillFactor` (1190) → `crop-completion-harvest.ts:1379`; performance, skill bonus and fatigue debit | source-verified |
| Skill modulates breakdown | No — `machinery.ts#breakdownHazard`/`#machineBreakdownProbability` have no skill input | source-verified (MO-01) |
| Autonomy bound in execution | scheduler binds only qualified operator and re-checks each tick; foremen barred from delegate-work operations via `foremanCanAssignOrder` | source-verified |

## Complete trace

- **Public tool/action + schema:** `get_worker_performance`, `coach_worker`, `warn_worker`, `set_autonomy_policy`, `train_worker`, `manage_workforce`.
- **Registration / availability:** `laborPerformanceToolEntries` 49.51–49.54; `laborTrainingToolEntries` 95; all in `labor` domain.
- **Handler:** `coachWorker`, `warnWorker`, `setAutonomyPolicy`, `trainWorker`, `advanceWorkerPerformanceNight`.
- **Engine mutation:** seam `performanceScore`, `coachingCount`, `warningCount`, `reviewThreshold`, `autoVerify`; `WorkerState.skill`.
- **Scheduler/Night caller:** `advanceWorkerPerformanceNight` in `runNightDomainPasses`; `advanceDelegationNight` reads autonomy policy.
- **Persisted state/invariants:** `WorkerSeamState` validated by `invariants-foundation.ts`; three scores deliberately separate (reliability/performance/delegationQuality).
- **Observation/alert:** `get_worker_performance` publishes score, tier, reliability, delegationQuality; `readiness.crew[].performance`.
- **Ledger/NAV:** coaching is bounded feedback (no direct cash); training charges $125; performance changes harvest value via `workerSkillFactor`.
- **Exact source symbols:** `performanceScore`, `advanceWorkerPerformanceNight`, `coachWorker`, `warnWorker`, `setAutonomyPolicy`, `reliabilityScoreFor`, `workerSkillFactor`, `trainWorker`.

## Assessment

**Partial.** Coaching, performance scoring, autonomy and observability are live and skill/fatigue change settled harvest value. The three scores are kept separate by design, and a high-skill operator does not reduce breakdown risk (MO-01), so the "avoids losses" requirement is only met on the value channel.
