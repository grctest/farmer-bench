# Stage 08 — Performance, coaching and autonomy

## Scope

Verify `workerPerformanceTier`, `coachWorker` and `warnWorker` persist field-worker
performance and performance feeds `workerSkillFactor` or `taskReviewScore`. Check
`setAutonomyPolicy` governs whether a foreman may verify field work, that ramp status and
performance are distinct, and that a failed review is recoverable.

## Evidence matrix

| Claim | Symbol | Where | Result | Evidence |
|---|---|---|---|---|
| tier bands published | `workerPerformanceTier`: strong ≥0.85, steady ≥0.65, watch ≥0.45, poor | `worker-performance.ts:42` | pass | source-verified |
| coaching / warning move score | `coachWorker` (+0.05), `warnWorker` (−0.05), bounded counts | `worker-performance.ts:139,170` | pass | source-verified |
| nightly score from verified/done/failed/refused tasks | `advanceWorkerPerformanceNight` (called from `runNightDomainPasses`) | `worker-performance.ts:270`; `labor-system.ts:551` | pass | source-verified |
| performance feeds settlement | `workerSkillFactor` reads `seam.performanceScore` | `workforce.ts:1342` | pass | source-verified |
| autonomy policy persists `reviewThreshold`/`autoVerify` | `setAutonomyPolicy` | `worker-performance.ts:198` | pass | source-verified |
| foreman may not verify without grant | `verifyTask` `AUTONOMY_POLICY_BLOCKED`; needs `autoVerify` and `score ≥ threshold` | `delegation.ts:270` | pass | source-verified |
| ramp and performance distinct | ramp on `hiredDay`/`skill`; performance on the worker seam | separate fields | pass | source-verified |
| failed review recoverable | `verify_task` outcome `ok` re-reviews; `reinstruct_task`; pay escrow release | `delegation.ts` | pass | source-verified |
| foreman critical override floor | `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE = 0.9` | `delegation.ts:45` | pass | source-verified |

## Trace

- **Exposed:** `coach_worker` (49.51), `warn_worker` (49.52), `set_autonomy_policy` (49.53),
  `get_worker_performance` (49.54).
- **Reachable:** `available` requires hired workers.
- **Executed:** handlers → `upsertWorkerSeam` writes feedback counts and score.
- **Effective:** `workerSkillFactor` and `taskReviewScore` read the seam.
- **Observable:** `get_worker_performance` returns tier, score, moraleBand,
  performance and delegation quality; readiness shows `reviewThreshold`, `autoVerify`,
  `performance`.

## Findings

- **FW-03** (Medium) overlaps: field *work-order* completions never reach the performance
  score because `verifyTask` only accepts tasks or haul orders.

## Verdict

**pass** (source-verified; FW-03 limits work-order coverage).

## Metadata

Seed none; ruleset standard; opening `standard`; horizon 365 days (source only).
