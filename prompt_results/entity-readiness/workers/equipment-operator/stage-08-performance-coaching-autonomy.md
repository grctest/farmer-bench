# Stage 8 — Performance, coaching and autonomy

Coaching and warnings persist operator performance, performance feeds `workerSkillFactor` and the review score, `set_autonomy_policy` governs foreman review of the operator's work, and a failed review is recoverable.

## Evidence matrix

| Item | Exact source symbol | Evidence |
|---|---|---|
| Performance tier | `workerPerformanceTier` (`worker-performance.ts:42-51`) |
| Coaching / warning | `coachWorker` (`139-167`), `warnWorker` (`170-195`) persist on the seam |
| Autonomy | `setAutonomyPolicy` (`198-245`), sole writer of `reviewThreshold`/`autoVerify` |
| Feeds skill factor | `workerSkillFactor` reads `performanceScore` (`workforce.ts:1174`) |
| Feeds review | `taskReviewScore` (`worker-performance.ts:86-106`) |
| Recoverable | `reinstructTask` (`delegation.ts:627-683`), re-review releases withheld pay (`367-405`) |
| Tools | `laborPerformanceToolEntries` (`tools/registry/labor-performance.ts:17-160`) |

## Trace

- Public action: `coach_worker`, `warn_worker`, `set_autonomy_policy`, `get_worker_performance`.
- Handler: `labor-performance.ts`.
- Engine mutation: `workerSeams`.
- Scheduler/Night: performance Night pass (`labor-system.ts:543`).
- Persisted state/invariants: `workerSeams`.
- Observation/alert: performance status.
- Ledger/NAV: withholding/release.
- Evidence: source-verified.

## Findings

None.

## Verdict

**Fully functional.**
