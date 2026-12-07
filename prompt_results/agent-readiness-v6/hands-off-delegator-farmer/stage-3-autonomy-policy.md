# Stage 3 — Autonomy policy

Bind a 0..1 `reviewThreshold` and `autoVerify` to an employed foreman and
prove how the threshold drives manual and Night review.

## Evidence matrix

| Gate | Evidence |
| --- | --- |
| Exposed | `set_autonomy_policy` (labor-performance.ts:69), one entry. |
| Reachable | No `available` predicate, but `setAutonomyPolicy` requires an employed foreman (worker-performance.ts:202-208) and rejects others with `FOREMAN_NOT_AUTHORISED`. |
| Executed | `setAutonomyPolicy` validates the threshold is finite and in [0,1] (worker-performance.ts:209-215), rounds to 2 dp and persists `reviewThreshold`/`autoVerify` on the seam. |
| Effective | `taskReviewScore` (worker-performance.ts:85-99) returns 1 for non-critical work; for critical work it returns `min(delegationQuality, performanceScore)` rounded to 2 dp. Night and manual review compare this to the floor. |
| Observable/recoverable | `get_worker_performance` exposes `reviewThreshold`, `autoVerify` and farm `delegationQuality`. |
| Settled/durable | Seam persists across ticks; `advanceWorkerPerformanceNight` scores each task once via `lastScoredTaskId`. |
| Repeatable/economical | Policy can be reset; no cash cost. |

## Per-stage trace

- **Tool/schema:** `set_autonomy_policy {workerId, reviewThreshold, autoVerify}`.
- **Registration/availability:** always visible; role-gated in the engine.
- **Handler:** `src/farmbench/engine/worker-performance.ts#setAutonomyPolicy`.
- **Engine mutation:** `workerSeams[workerId].reviewThreshold`, `.autoVerify`.
- **Scheduler/Night caller:** `advanceDelegationNight`
  (delegation.ts:443-452) reads `managerSeam.autoVerify` and
  `managerSeam.reviewThreshold`; manual `verifyTask` reads the same seam
  (delegation.ts:322-338).
- **Persisted state/invariants:** worker seam; `assertDelegationState` in
  `state/invariants-extra.ts`.
- **Observation/alert:** performance report.
- **Ledger/NAV:** indirect (wage withholding in Stage 6).
- **Source symbol:** `src/farmbench/engine/worker-performance.ts#taskReviewScore`,
  `#setAutonomyPolicy`, `#performanceScore`, `#delegationQuality`,
  `#advanceWorkerPerformanceNight`.
- **Evidence class:** source-verified.

## Notes

The threshold interacts with owner supervision as follows: owner review is
unconditional (delegation.ts:322), while a foreman needs `autoVerify === true`
**and** `taskReviewScore >= reviewFloor` for both manual review
(delegation.ts:334-337) and Night auto-verification (delegation.ts:447-452).
Critical-only behavior comes from `taskReviewScore` returning 1 for
non-critical kinds. This stage is **partially functional** because the
resulting review outcomes do not reach rankability (finding D-01).
