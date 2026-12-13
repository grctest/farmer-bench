# Stage 5 — Task assignment and review/delegation authority

`set_autonomy_policy` is the sole grant of foreman review power, owner supervision is never assignable, and unreviewed critical work fails closed at Night. The published 0.9 critical-override floor is effectively unreachable because the score it compares is capped by the subordinate's default performance.

## Evidence matrix

| Item | Exact source symbol | Evidence |
|---|---|---|
| Policy grant | `setAutonomyPolicy` (`worker-performance.ts:198-245`): foreman role required (`FOREMAN_NOT_AUTHORISED`), available required (`MANAGER_EXHAUSTED`), `reviewThreshold` validated 0..1, sets `autoVerify` |
| Policy tool | `set_autonomy_policy` (`tools/registry/labor-performance.ts:69-110`) |
| Manual review without policy | `verifyTask` foreman branch: `FOREMAN_NOT_AUTHORISED` when no seam policy, `AUTONOMY_POLICY_BLOCKED` when `autoVerify` false or score < floor (`delegation.ts:331-347`) |
| Critical override | `foremanOverride` requires failed critical, reviewer = manager, autoVerify, and `taskReviewScore >= FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE (0.9)` (`delegation.ts:294-307`, `41-42`) |
| Review score | `taskReviewScore` = `min(delegationQuality, performanceScore(seam of task.workerId))` (`worker-performance.ts:86-106`); `DEFAULT_PERFORMANCE_SCORE = 0.85` (`27`) |
| Owner unassignable | `assignReport` returns `INVALID_REPORT` for `workerId === ORG_OWNER_ID` (`delegation.ts:193`) |
| Fail closed | `advanceDelegationNight`: overdue critical tasks without an auto-verified live foreman become `failed` (`delegation.ts:449-481`); only a foreman who is employed, available and over the floor auto-verifies (`463-470`) |
| Delegate | `delegateWorkOrder` (`delegation.ts:686-779`) |

## Trace

- Public action: `set_autonomy_policy`, `verify_task`, `delegate_work_order`, `assign_report`.
- Handler: `labor-performance.ts`, `delegation.ts`.
- Engine mutation: `workerSeams.reviewThreshold/autoVerify`, task review fields, order operator.
- Scheduler/Night: `advanceDelegationNight` inside the Night pass.
- Persisted state/invariants: `taskAssignments`, `workerSeams`.
- Observation/alert: task queue, delegation status, `reviewBacklog`.
- Ledger/NAV: withheld pay escrow for failed critical work (`labor.ts:364-406`).
- Evidence: source-verified.

## Findings

- **FOR-01 (Medium):** `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE = 0.9` is compared with a score capped by the **assigned hand's** rolling performance (`taskReviewScore` uses the seam of `task.workerId`, default 0.85). A new hand with a perfect instruction record still scores at most 0.85, so the override is impossible regardless of how well the foreman performs; the reviewer's own `performanceScore` never enters the score.
- **FOR-05 (Low):** when a foreman *is* the task manager but lacks policy or score for a failed critical task, `verifyTask` returns `NOT_TASK_MANAGER` (`delegation.ts:305-307`) rather than `AUTONOMY_POLICY_BLOCKED`/`FOREMAN_NOT_AUTHORISED`, pointing the agent at the wrong recovery.

## Verdict

**Partially functional.** Policy grant, owner-only supervision and fail-closed Night review work; the override refinement is effectively dead at default performance (FOR-01).
