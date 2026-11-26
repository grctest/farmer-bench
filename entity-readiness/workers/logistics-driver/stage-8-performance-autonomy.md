# Stage 8 — Performance, coaching and autonomy

This stage checks that performance tiers, coaching, warnings and autonomy policy persist, that performance feeds `workerSkillFactor` or `taskReviewScore`, that `setAutonomyPolicy` governs review of delegated hauls, that late deliveries affect performance, and that a failed review is recoverable.

## Evidence matrix

| Claim | Evidence class | Source symbol (file:line) | Result |
|---|---|---|---|
| `workerPerformanceTier`, `coachWorker`, `warnWorker` persist | source-verified | `engine/worker-performance.ts:41-49,131-188` | Pass |
| `setAutonomyPolicy` persists foreman review floor | source-verified | `engine/worker-performance.ts:190-229` | Pass |
| Performance feeds skill factor / review score | source-verified | `engine/workforce.ts:649-661`; `engine/worker-performance.ts:85-99` | Pass for chores |
| Autonomy governs review of delegated **hauls** | source-verified | `engine/delegation.ts:237-283`; `engine/task-assignments.ts:40-127` | **Fail — LOG-007** |
| Late deliveries affect performance | source-verified | `tools/registry/markets.ts` + `engine/market-system.ts#applyDeliveryWindowMisses` | Partial (buyer standing, not driver score) |
| Failed review recoverable | source-verified | `engine/labor.ts:120-167`; `engine/delegation.ts:191-234` | Pass for chores |

## Full trace

**Public tool/action + exact schema.** `coach_worker`, `warn_worker`, `set_autonomy_policy`, `get_worker_performance`, `promote_worker`, `assign_report`, `verify_task`, `delegate_work_order` (`tools/registry/labor-performance.ts`, `tools/registry/delegation.ts`, `tools/registry/labor.ts:432-487`). Generated schemas cover `workerId`, `reviewThreshold`, `autoVerify`, `taskId`, `outcome`, `reviewerId` (source-verified).

**Registration / availability.** Single registrations; `laborPerformanceToolEntries` and `delegationToolEntries` spread once (`tools/registry.ts:172,174`). `set_autonomy_policy` requires an employed worker with `role === 'foreman'` (`engine/worker-performance.ts:201-208`).

**Handler.** `coachWorker` raises `performanceScore` by 0.05 after at least one completed task (131-160); `warnWorker` lowers by 0.10 (163-188); `setAutonomyPolicy` stores `reviewThreshold` and `autoVerify` on the seam (191-229). `verifyTask` (`engine/delegation.ts:191-234`) checks `state.taskAssignments`; `advanceDelegationNight` (237-283) auto-verifies critical chore tickets when `taskReviewScore >= reviewThreshold` and `autoVerify`, otherwise fails them closed. `advanceWorkerPerformanceNight` (`engine/worker-performance.ts:231-293`) folds finished chore tickets into the rolling score once per `lastScoredTaskId`.

**Engine mutation.** All feedback lives on `WorkerSeamState` via `upsertWorkerSeam` (`engine/task-assignments.ts:587-602`). `workerSkillFactor` (`engine/workforce.ts:650-661`) reads `seam.performanceScore`; `planChore` passes it into `gradeTaskWork` (`engine/task-assignments.ts:831-842`) and `assign_task` passes `workerSkillFactor` as `skillFactor` (`tools/registry/labor.ts:851`). **Haul work orders are not `taskAssignments`**, so none of `coachWorker`, `warnWorker`, `taskReviewScore`, `advanceWorkerPerformanceNight` or `setAutonomyPolicy` reaches a load/delivery (LOG-007). Delivery-window misses price buyer standing in `applyDeliveryWindowMisses` (`engine/market-system.ts`), not the driver's seam.

**Scheduler / Night caller.** `advanceWorkerPerformanceNight` is invoked from the shared Night domain passes inside `createLaborSystem` (`engine/labor-system.ts:583-622,1070`); `advanceDelegationNight` is invoked before it (`engine/delegation.ts#advanceDelegationNight` call in labor-system).

**Persisted state + invariants.** `WorkerSeamState.performanceScore`, `coachingCount`, `warningCount`, `reviewThreshold`, `autoVerify`, `lastScoredTaskId` (`engine/state/foundation-seams.ts`), validated by `assertWorkerSeams` (`invariants-foundation.ts:386-394`) and `assertDelegationState` (`invariants-extra.ts:483`).

**Observation / alert.** `get_worker_performance` returns `workerPerformanceReport` (`engine/worker-performance.ts:296-330`); `CrewReadinessObservation.performance` (`engine/observe-views.ts:1927`); `reviewBacklog` (chore tickets only, `engine/observe.ts:1838-1845`); failed critical review emits `CRITICAL_TASK_REVIEW_FAILED` with `enablingTool: 'verify_task'` (`engine/labor.ts:156-165`).

**Ledger / NAV settlement.** No direct NAV bucket for performance; withheld pay is escrowed and released by review (`engine/labor.ts:132-153`), and payroll posts via `pay_payroll` (stage 6).

## Gate assessment

Exposed Pass · Reachable Pass · Executed Pass · Effective **Partial (LOG-007)** · Observable Pass · Settled Pass · Repeatable Not re-probed.

**Stage verdict: Partially functional.** The performance machinery is live and durable for chore tickets; it does not extend to delegated haul work orders, so coaching/review cannot change a logistics driver's load outcome.
