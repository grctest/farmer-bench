# Stage 8 — Performance, autonomy and self-supervision (owner)

Scope: verify performance/coaching/autonomy tools target hired staff, not the owner, and delegating review to a foreman never makes the owner assignable. `source-verified`; runtime not re-probed.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Performance tools hired-only | `coachWorker`/`warnWorker` (`worker-performance.ts`), `setAutonomyPolicy` (`:191-229`) | source-verified | `hasEmployedWorker` gate rejects owner id |
| Owner root reviewer | `verifyTask` (`delegation.ts:221-324`), `orgChart` root (`:103`) | source-verified | owner always authorized |
| Delegated review bounded | `setAutonomyPolicy` sets foreman `reviewThreshold`/`autoVerify` only (`:216-220`) | source-verified | owner remains root |
| No owner performance seam | owner capacity changes only via fatigue/injury (`slipForOperator`, `ownerCapacityMultiplier`) | source-verified | no coached-owner path |

## Complete trace

| Field | Value / source symbol |
|---|---|
| Public tool/action + schema | `coach_worker`, `warn_worker`, `set_autonomy_policy`, `get_worker_performance` |
| Registration / availability | `laborPerformanceToolEntries` |
| Handler | inline handlers → `worker-performance.ts` |
| Engine mutation | persists foreman/hired performance seams |
| Scheduler/Night caller | `advanceWorkerPerformanceNight` (Night pass) |
| Persisted state / invariants | worker seams survive ticks |
| Observation / alert | `get_worker_performance` publishes tier/score |
| Ledger/NAV settlement | failed reviews withhold/release pay via `settleWorkerPay` |
| Evidence class | source-verified (no runtime probe) |

## Findings

No stage-specific finding. See `findings-and-fixes.md`.

## Regression scenarios

- Positive: `set_autonomy_policy` on an employed foreman sets threshold 0.7 and autoVerify.
- Negative: `coach_worker` with `workerId:'W-owner'` returns `UNKNOWN_WORKER` with no seam.
- Probe status: **not run**.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **fully functional at source level** in current source; current symbol(s) verified: `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`, `MAX_SPEND_AUTHORITY_CENTS`. No open finding is carried by this stage in current source. No runtime provider or full suite was run.
