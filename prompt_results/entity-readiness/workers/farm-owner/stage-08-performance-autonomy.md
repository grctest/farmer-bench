# Stage 8 — Performance, autonomy and supervision

The owner stays the root reviewer even when a foreman holds delegated review authority; performance, coaching and warnings apply to hired staff, and persisted scores/fatigue feed assignments.

## Evidence matrix

| Item | Exact source symbol | Evidence |
|---|---|---|
| Root reviewer | `canSupervise` returns true for the owner unconditionally (`delegation.ts:57-66`); `verifyTask` owner path skips policy and rest checks (`318-348`) | source-verified |
| Foreman grant | `setAutonomyPolicy` (`worker-performance.ts:198`), tool `set_autonomy_policy` (`tools/registry/labor-performance.ts:69`); foreman review requires `autoVerify` and a score floor (`delegation.ts:331-347`) | source-verified |
| Critical override | `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE = 0.9` (`delegation.ts:41-42`, used `296-307`) | source-verified |
| Performance tiers | `workerPerformanceTier` (`worker-performance.ts:42`); `coachWorker` (`139`); `warnWorker` (`170`) | source-verified |
| Persisted performance | `workerSeams.performanceScore` read by `workerSkillFactor` (`workforce.ts:1174`) and review floors | source-verified |
| Fatigue affects assignment | `workerAvailable` (`labor.ts:465-476`); owner fatigue through activation and Night band, not `workerAvailable` | source-verified |
| Delegation does not transfer root | `assignReport` can place a hand under a foreman; the owner node remains `managerId: W-owner` of itself (`delegation.ts:109-128`) | source-verified |

## Trace

- Public action: `verify_task`, `assign_report`, `coach_worker`, `warn_worker`, `set_autonomy_policy`,
  `get_worker_performance`.
- Handler: `tools/registry/delegation.ts`, `labor-performance.ts`.
- Engine mutation: task review state, worker seams, morale/performance.
- Scheduler/Night: `advanceWorkerPerformanceNight` in `runNightDomainPasses`
  (`labor-system.ts:542-544`).
- Persisted state/invariants: `workerSeams`, `taskAssignments`.
- Observation/alert: `get_worker_performance`, delegation status.
- Ledger/NAV: none for the owner.
- Evidence: source-verified.

## Findings

None. Delegate review is bounded and the owner's root role is structural, not transferable.

## Verdict

**Fully functional.**
