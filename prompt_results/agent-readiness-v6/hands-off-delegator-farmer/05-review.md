# Stage 5 - Review

Fixed setup: seed 42, standard ruleset, standard opening scenario, 365-day
horizon. Runtime not re-probed. Evidence class: **source-verified**.

## Verdict

**Partially functional.** The review loop, two-way messages, re-instruction,
coaching and warnings are real and bounded, and the three crew metrics are
distinct. The withholding accounting can over-hold and then crash a valid
owner review.

## Evidence matrix

| Gate | Public tool/action | Schema/registration | Handler | Mutation | Scheduler/Night caller | Persisted state/invariants | Observation/alert | Ledger/NAV | Exact source symbol | Class |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Exposed | `verify_task` | order 113, M/A/E | delegation entry | task review | - | task, seam | - | wage hold/release | `tools/registry/delegation.ts:69-118`; `engine/delegation.ts:227-426` | source-verified |
| Exposed | `report_task_blocker` | order ~116 | delegation entry | appends message | - | blockers <= 8 | queue | - | `delegation.ts:163-188`; `engine/delegation.ts:577-589` | source-verified |
| Exposed | `request_task_clarification` | delegation entry | - | appends | - | <= 8 | queue | - | `engine/delegation.ts:591-606` | source-verified |
| Exposed | `refuse_task` | delegation entry | - | status refused | Night | refusal reason | queue | - | `engine/delegation.ts:608-624` | source-verified |
| Exposed | `reinstruct_task` | delegation entry | `reinstructTask` | re-score + audit | - | instruction audit | - | - | `engine/delegation.ts:626-683` | source-verified |
| Executed | terminal guard | - | - | `done/verified/failed` not reinstructable | - | - | `TASK_NOT_REINSTRUCTABLE` | - | `delegation.ts:642-648` | source-verified |
| Executed | reviewer authority | - | `canSupervise`, manager match | refuses | - | - | `MANAGER_NOT_FOREMAN`, `NOT_TASK_MANAGER`, `MANAGER_EXHAUSTED` | - | `delegation.ts:318-330` | source-verified |
| Executed | foreman policy | - | `taskReviewScore >= threshold` | refuses | - | seam | `AUTONOMY_POLICY_BLOCKED` | - | `delegation.ts:331-348` | source-verified |
| Effective | review outcome | - | - | `reviewed_ok`/`reviewed_bad`, verified | Night scoring | task + worker | - | - | `delegation.ts:349-407` | source-verified |
| Effective | release | - | - | bounded release | - | `withheldPayCents` | - | `wagesPayableCents` | `delegation.ts:364-404` | source-verified |
| Executed | coaching/warning | `coach_worker`, `warn_worker` | `worker-performance.ts:139-195` | EWMA +/- step | - | caps 4/6 | `RECORD_CAP_EXCEEDED` | - | `worker-performance.ts:139-195` | source-verified |
| Settled | Night scoring | - | `advanceWorkerPerformanceNight` | EWMA once per task id | Night | `lastScoredTaskId` | - | - | `worker-performance.ts:270-331` | source-verified |
| Observable | 3 metrics | - | `workerPerformanceReport` | none | - | reliability vs performance vs delegationQuality | - | - | `worker-performance.ts:27-78, 368-403`; `task-assignments.ts#reliabilityScoreFor` | source-verified |

## Trace

- `verify_task` finds a lifecycle task (or a haul order), checks manager
  authority, availability, and for a foreman the autonomy grant and review
  floor, then stamps the task verified with `reviewSource: 'manager'` and the
  outcome (`delegation.ts:318-361`).
- An owner `ok` review of a failed critical task reopens it and releases
  withheld wages bounded by `min(withheldPayCents, task.hours x wage)`
  (`delegation.ts:364-404`), then `assertWithholdingReconciled` throws if any
  hold remains with no unreviewed failure (`delegation.ts:408-410`;
  `labor.ts:416-441`).
- Two-way messages are trimmed to 200 chars and capped at 8 per task
  (`delegation.ts:554-624`). `reinstruct_task` refuses terminal states,
  re-scores wording, appends an audit row and reopens the task as accepted
  (`delegation.ts:626-683`).
- `advanceWorkerPerformanceNight` folds each finished task into the EWMA once
  by numeric task id, tracking rework/incidents, then applies haul reviews
  (`worker-performance.ts:270-365`).
- Reliability (`reliabilityScoreFor`), performance (`performanceScore`) and
  delegation quality (`delegationQuality`) are separate metrics with separate
  defaults (`worker-performance.ts:27-78, 368-403`).

## Findings

- **HD-02 (Critical).** The same failed critical task is counted for withholding
  on every Night that the hand has fresh accrual (`labor-system.ts:980-984`;
  `labor.ts:444-462`), but release is capped at the task's own
  `hours x wage` (`delegation.ts:367-373`) and the leftover hold trips
  `assertWithholdingReconciled` (`labor.ts:432-440`). This strands wages and
  can throw on a legitimate owner approval. Fix: track withheld cents per
  task id (or cap the accumulated hold at the task's own value) and reconcile
  the release against the per-task hold instead of asserting.
- **HD-08 (Low).** `refuse_task` sets `refused` and Night scores it, but
  `reinstruct_task` rejects `done/verified/failed` only, so a refused task is
  re-instructable - intended - while a reviewed_bad task is left `done` and
  cannot be re-instructed (`delegation.ts:642-648, 471-481`).
