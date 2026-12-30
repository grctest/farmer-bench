# Stage 08 — Performance, coaching and autonomy

Prompt section 3.8.

Evidence class: **source-verified**.

## Evidence matrix

| Check | Result | Symbol | Evidence |
|---|---|---|---|
| Performance tiers | `workerPerformanceTier(score)` steps the rolling score | `engine/worker-performance.ts#workerPerformanceTier` | source-verified |
| `coachWorker` | raises `performanceScore` by `FEEDBACK_SCORE_STEP`, requires `tasksCompleted >= 1`, bounded by `MAX_COACHING_EVENTS` | `engine/worker-performance.ts#coachWorker` | source-verified |
| `warnWorker` | lowers `performanceScore` by 2× the step, bounded by `MAX_WARNINGS` | `engine/worker-performance.ts#warnWorker` | source-verified |
| Performance feeds pricing | `workerSkillFactor` reads `seam.performanceScore ?? 0.85` and weights it 0.1 in the milk multiplier | `engine/workforce.ts#workerSkillFactor` | source-verified |
| Performance is scored from tasks | `advanceWorkerPerformanceNight` folds `taskAssignments` (graded work quality / review outcome) into the seam once per ticket | `engine/worker-performance.ts#advanceWorkerPerformanceNight` | source-verified |
| Milking creates a task? | no — the collect path does not append a `TaskAssignmentState`; `tasksCompleted` stays 0 for a pure milker | `tools/livestock/registry-livestock.ts#collectLivestock` | source-verified |
| Autonomy policy | `setAutonomyPolicy` requires an employed foreman with `role === 'foreman'` and `workerAvailable`; sets `reviewThreshold` + `autoVerify` consulted by `advanceDelegationNight` | `engine/worker-performance.ts#setAutonomyPolicy`; `engine/delegation.ts#advanceDelegationNight` | source-verified |
| Review of parlour results | none (no ticket, no work order) — so `setAutonomyPolicy` never governs milking | `engine/delegation.ts` | source-verified |
| Failed health review recoverable | no health review exists; the persistable failure is a gate rejection (`SCC_DUMPED`/`WITHDRAWAL_BLOCKED`), recoverable by treating/observing withdrawal | `registry-livestock.ts#collectLivestock` | source-verified |

## Findings

- **MILK-07 (Medium):** the performance/coaching loop is inert for a pure
  milker: `coachWorker` requires `tasksCompleted >= 1` but milking never creates
  a task, so `performanceScore` stays at the 0.85 default and the quality term
  never reflects milking outcomes.
- **MILK-03 (Medium):** no delegation/review surface for milking, so a foreman
  autonomy policy cannot govern it.

## Stage verdict

**Not functional for milking** (source-verified): the hooks exist but no
milking outcome reaches them.
