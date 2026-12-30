# Stage 8 — Performance, coaching and autonomy

## Scope

Performance feeds `reliabilityScoreFor` and skill progression; coaching raises skill; the worker executes within standing-duty and work-order autonomy; the agent can see a score and next enabling action; a high-skill certified worker differs from a low-skill one in quality and drift risk.

## Stage verdict

**Partially functional** — the performance/coaching surface exists and is observable, but skill does not affect spray quality or drift (SPRAY-06).

## Evidence matrix

| Layer | Detail | Source symbol | Evidence class |
|---|---|---|---|
| Public tools | `get_worker_performance` (readOnly, phase `*`), `coach_worker`, `warn_worker`, `set_autonomy_policy`, `promote_worker`. | `tools/registry/labor-performance.ts#laborPerformanceToolEntries` | source-verified |
| Score | `performanceScore` (rolling EWMA, neutral 0.85); `advanceWorkerPerformanceNight` folds finished task outcomes once; `workerPerformanceTier` bands it. | `engine/worker-performance.ts#advanceWorkerPerformanceNight`, `performanceScore` | source-verified |
| Coaching | `coachWorker`/`warnWorker` bounded feedback moving the score; `setAutonomyPolicy` sets `reviewThreshold` and `autoVerify` for a foreman; `advanceDelegationNight` consults it. | `engine/worker-performance.ts#coachWorker`, `warnWorker`, `setAutonomyPolicy`; `engine/delegation.ts#advanceDelegationNight` | source-verified |
| Reliability | `reliabilityScoreFor` is attendance reliability, separate from performance; `noShowProbFor` consumes it. | `engine/task-assignments.ts#reliabilityScoreFor`, `noShowProbFor` | source-verified |
| Skill progression | Cert pass grants +0.1 skill; `trainWorker` buys +0.1 for 12,500¢; `workerSkillFactor` = 0.9 + performance×0.1 + skill bonus − fatigue debit. | `engine/workforce.ts#attemptCertification`; `engine/labour-management.ts#trainWorker`; `engine/workforce.ts#workerSkillFactor` | source-verified |
| Effect on spray | `workerSkillFactor` is consumed at harvest settlement and milking only; `applySprayWorkOrderCore` has no operator skill term in `sprayCoverageEfficacy`, drift or over-application. | `engine/crop-completion-harvest.ts` line 1464; `engine/crop-operations.ts#applySprayWorkOrderCore` | source-verified |
| Observation | `get_worker_performance` returns score, tier, morale band, resignation risk, task/coaching/warning/incident counts, reliability and injury-risk projection; names `verify_task` when failed tasks await review. | `tools/registry/labor-performance.ts#get_worker_performance` | source-verified |

## Trace summary

The agent can read a hand's rolling quality score and act via `coach_worker` / `warn_worker` / `train_worker` / `certify`. However, holding a higher skill or better performance changes nothing about spray efficacy, drift or over-application — only hiring and certification probability. That breaks the prompt's "high-skill certified worker behaves differently" expectation (SPRAY-06).

## Findings referenced

- SPRAY-06.
