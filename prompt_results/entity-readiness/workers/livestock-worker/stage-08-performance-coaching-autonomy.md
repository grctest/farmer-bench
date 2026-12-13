# Stage 8 - Performance, coaching and autonomy

Stage verdict: **Partially functional**.

Coaching, warnings, autonomy policy and the rolling performance score exist and are persisted, and
performance feeds `workerSkillFactor` and `taskReviewScore`. Duty attendance outcomes do not feed
them.

## Trace

| Concern | Evidence (source-verified) |
|---|---|
| Rolling score | [[src/farmbench/engine/worker-performance.ts#advanceWorkerPerformanceNight]] folds verified/done/failed/refused tickets into an EWMA (`PERFORMANCE_EWMA_WEIGHT = 0.2`), default 0.85 (27-35, 270-330). |
| Tier readout | [[src/farmbench/engine/worker-performance.ts#workerPerformanceTier]] (42-51); report at 368-403 includes `moraleBand`. |
| Coaching/warning | `coachWorker` (139-168) and `warnWorker` (170-196) bounded by 4/6 events, +-0.05 step. |
| Autonomy | [[src/farmbench/engine/worker-performance.ts#setAutonomyPolicy]] (198-268): foreman-only `reviewThreshold` 0..1 and `autoVerify`, consulted by `advanceDelegationNight` (delegation.ts:455-480). |
| Feeds skill | `workerSkillFactor` reads `seam.performanceScore` (workforce.ts:1160-1165); `taskReviewScore` reads performance and delegation quality (worker-performance.ts:86-137). |

## Findings

- **LW-08 (Low)** - a duty `late`/`no_show` never reaches the performance score, so a hand that
  skips its standing duties every interval can keep a neutral 0.85 score and a full skill factor.
- Confirmations: a failed critical review is recoverable - `reinstruct_task` re-scores
  non-terminal tickets and `verifyTask` reopens a failed task and reconciles the wage hold
  (`assertWithholdingReconciled`, labor.ts:404-428).
