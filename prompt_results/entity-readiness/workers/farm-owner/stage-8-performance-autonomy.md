# Stage 8: Performance, autonomy and self-supervision

## Auditor stance

Seed `farmbench-audit-049-owner`, owner-only then hired crew, 365 days. **Stage verdict: Functional.** Evidence: source-verified. Runtime not re-probed.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Performance tools target hired hands | `coachWorker`/`warnWorker` (`worker-performance.ts:132,163`), `setAutonomyPolicy` (`:191-229`) | source-verified | `hasEmployedWorker` gate rejects owner id |
| Owner is root reviewer | `verifyTask` (`delegation.ts:221-324`), `orgChart` root (`:103-109`) | source-verified | owner always authorized; cannot be coached/warned into another role |
| Delegated review does not reassign owner | `setAutonomyPolicy` only grants foreman seam `reviewThreshold`/`autoVerify` (`:191-229`) | source-verified | owner remains root |
| Performance affects owner only via fatigue/injury | `slipForOperator` (`scheduler/index.ts:195-224`), `ownerCapacityMultiplier` | source-verified | no owner performance seam |

## Complete trace

| Gate | Evidence |
|---|---|
| Exposed | `coach_worker`, `warn_worker`, `set_autonomy_policy`, `get_worker_performance` registered once in `laborPerformanceToolEntries`. |
| Reachable | Tools require an employed worker id; owner-only farm has none. |
| Executed | Handlers call `worker-performance.ts` functions and persist to `workerSeams`. |
| Effective | Hired performance changes `taskReviewScore`/review authority; no owner seam is created. |
| Observable/recoverable | `get_worker_performance` publishes tier/score; failed review recoverable via `verify_task`. |
| Settled/durable | Worker seams persist through Night (`advanceWorkerPerformanceNight`, `worker-performance.ts:232`). |
| Repeatable/economical | Deterministic scoring; no run executed. |

## Stage-specific trace

`setAutonomyPolicy` enforces that only an employed `foreman` may receive review authority (`worker-performance.ts:196-210`) and validates `reviewThreshold ∈ [0,1]` (`:212-218`). The owner cannot be given a performance seam or removed from the root; `verifyTask`'s owner branch (`:268-313`) bypasses foreman policy checks entirely.

## Stage findings and fixes

No stage-specific finding. See `findings-and-fixes.md`.

## Positive / negative regression scenarios

- Positive: `set_autonomy_policy` on an employed foreman sets a 0.7 threshold and autoVerify.
- Negative: `coach_worker` with `workerId: 'W-owner'` returns `UNKNOWN_WORKER` and creates no seam.
- Probe status: **not run**.
