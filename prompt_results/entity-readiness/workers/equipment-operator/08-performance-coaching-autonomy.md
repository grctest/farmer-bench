# Stage 8 — Performance, coaching and autonomy

**Verdict: Partially functional (source-verified).** Operator performance is scored nightly from verified work, coach/warn are bounded and persisted, performance feeds both `workerSkillFactor` and task review scoring, and `set_autonomy_policy` gates foreman verification. A failed review is recoverable (task reopened / escrow handled), not fatal.

## Evidence matrix

| Criterion | Evidence (source-verified) | Result |
|---|---|---|
| **Exposed** | `coach_worker`, `warn_worker`, `set_autonomy_policy`, `get_worker_performance` are single registry entries | Pass |
| **Reachable** | Coaching/warning requires an employed worker; autonomy requires an employed foreman | Pass |
| **Executed** | `coachWorker`/`warnWorker` move the score with bounded event cap; boundaries persist to the worker seam | Pass |
| **Effective** | `performanceScore` feeds `workerSkillFactor`; `taskReviewScore` feeds `verifyTask`; `autoVerify` gates foreman review | Pass |
| **Observable** | `get_worker_performance` exposes score, tier, morale band, resignation risk, counts and `delegationQuality` | Pass |
| **Durable** | `WorkerSeamState` performance/coaching/warning counters persist across Night passes; review can be re-opened | Pass |

## Complete trace

- **Performance store:** `workerPerformanceTier` (`src/farmbench/engine/worker-performance.ts`) maps 0–1 → `strong` (≥0.85) / `steady` (≥0.65) / `watch` (≥0.45) / `poor`; `performanceScore` defaults to a neutral baseline; `advanceWorkerPerformanceNight` scores verified/done/failed/refused tasks once using `gradeTaskWork`.
- **Coaching / warnings:** `coachWorker` / `warnWorker` (`worker-performance.ts`) apply a bounded `FEEDBACK_SCORE_STEP = 0.05`, with `MAX_COACHING_EVENTS = 4` and `MAX_WARNINGS = 6`; the counts persist on the worker seam.
- **Skill/performance coupling:** `workerSkillFactor` (`workforce.ts:1342`) includes `performanceScore * 0.1`; `gradeTaskWork` / `taskReviewScore` (`task-assignments.ts`, `delegation.ts`) consume the persisted score when judging work.
- **Autonomy:** `setAutonomyPolicy` requires a foreman role and stores `autoVerify` and a 0–1 `reviewThreshold` on that foreman's seam; `verifyTask` and `advanceDelegationNight` consult both. A non-authorised or below-threshold review returns `FOREMAN_NOT_AUTHORISED` / `AUTONOMY_POLICY_BLOCKED`; the owner may always review and re-open a failed critical task.
- **Recovery:** a failed review re-opens the ticket and retains its history; critical failed-work withholding is recorded on the worker (`failedCriticalPayCents`) and is bounded, so a bad review does not destroy the operator's record or corrupt state.
- **Observation:** `get_worker_performance` returns score, tier, `moraleBand`, `resignationRisk`, counts, reliability and `delegationQuality`; `get_observation` publishes `taskReviewScore`, `reviewThreshold`, `autoVerify`.

## Findings

- No new defects.
