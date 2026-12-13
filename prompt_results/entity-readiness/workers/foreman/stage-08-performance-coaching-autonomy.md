# Stage 8 — Performance, coaching and autonomy

Coaching and warnings persist performance changes on the foreman's seam, and `set_autonomy_policy` is the only grant of review power - `autoVerify` cannot be set through any other tool. Failed reviews are recoverable.

## Evidence matrix

| Item | Exact source symbol | Evidence |
|---|---|---|
| Tiers | `workerPerformanceTier` (`worker-performance.ts:42-51`) |
| Coaching | `coachWorker` (`worker-performance.ts:139-167`): employed worker, cap, +step, persists `coachingCount` |
| Warning | `warnWorker` (`worker-performance.ts:170-195`): -2 steps, persists `warningCount` |
| Autonomy | `setAutonomyPolicy` (`worker-performance.ts:198-245`) - sole writer of `reviewThreshold`/`autoVerify` |
| Tools | `coach_worker`, `warn_worker`, `set_autonomy_policy`, `get_worker_performance` (`tools/registry/labor-performance.ts:23-160`) |
| Feeds review | `performanceScore` used by `taskReviewScore` (`worker-performance.ts:86-106`) and `workerSkillFactor` (`workforce.ts:1174`) |
| Recoverable failure | failed tasks can be re-instructed (`reinstructTask`, `delegation.ts:627-683`) and re-reviewed; withheld pay released on `ok` review (`delegation.ts:367-405`) |

## Trace

- Public action: `coach_worker`, `warn_worker`, `set_autonomy_policy`.
- Handler: `labor-performance.ts`.
- Engine mutation: worker seam performance/counters, policy.
- Scheduler/Night: performance Night pass (`labor-system.ts:543`).
- Persisted state/invariants: `workerSeams`.
- Observation/alert: `get_worker_performance`, tier readouts.
- Ledger/NAV: none.
- Evidence: source-verified.

## Findings

- **FOR-01 (Medium, shared with stage 5):** the foreman's own performance feeds `workerSkillFactor` but not the critical-override score, which uses the subordinate's seam.

## Verdict

**Fully functional** for coaching/warning persistence and the autonomy grant.
