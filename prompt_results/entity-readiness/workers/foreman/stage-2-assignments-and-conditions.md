# Stage 2: Best/worst assignments and working conditions

## Auditor stance

Seed `farmbench-audit-049-foreman`, 365 days. **Stage verdict: Partially functional (FOR-02 Low).** Evidence: source-verified. Runtime not re-probed.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Allowlist | `FOREMAN_TASK_ALLOWLIST` (`delegation.ts:428-439`), `foremanCanAssign` (`:441-443`) | source-verified | consumed by `assign_task` (`tools/registry/labor.ts:1163`), **not scheduler** (FOR-02) |
| Blocklist | `FOREMAN_BLOCKED_OPERATIONS = ['spray','harvest']` (`:446`), `foremanCanAssignOrder` (`:454-455`) | source-verified | enforced in `delegateWorkOrder` (`:622`) and `operatorQualifiedForOperation` (`scheduler/index.ts:308`) |
| Rejection code | `FOREMAN_NOT_AUTHORISED` (`delegation.ts:304`, `:622`) | source-verified | specific, non-destructive |
| Hours/fatigue | `updateWorkerDay` (`labor.ts:112-132`), `workerAvailable` (`:270-277`) | source-verified | foreman hours/fatigue accrue like any hired hand |

## Complete trace

| Gate | Evidence |
|---|---|
| Exposed | `assign_task`, `delegate_work_order` registered once in their registries. |
| Reachable | Valid employed foreman + allowed task/operation; blocklist checked before binding. |
| Executed | Dispatcher → handler → `foremanCanAssign` / `foremanCanAssignOrder` → task or work-order mutation. |
| Effective | Allowed chores persist as tasks; spray/harvest delegation refused. |
| Observable/recoverable | Rejection names the blocklist/code; reassign to owner or another hand recovers. |
| Settled/durable | Tasks and seams persist through Night. |
| Repeatable/economical | Deterministic checks; no run executed. |

## Stage-specific trace

The allowlist covers `water_round`, `water_rounds`, `records_filing`, `parts_run`, `forage_cut_check`, `feeding_assist`, `fence_patrol`, `ditch_mowing`, `lane_culvert_check` (`delegation.ts:428-439`). The prompt says the allowlist is enforced in the scheduler; source shows it is enforced in the `assign_task` tool handler (`tools/registry/labor.ts:1163`) while the scheduler enforces only the blocklist (`scheduler/index.ts:308`). Both gates are live — FOR-02 is an attribution drift, not a dead mechanic.

## Stage findings and fixes

FOR-02 (Low). See `findings-and-fixes.md`.

## Positive / negative regression scenarios

- Positive: `assign_task` with an allowed chore and a foreman manager succeeds.
- Negative: spray/harvest delegation returns `FOREMAN_NOT_AUTHORISED` with unchanged work orders.
- Probe status: **not run**.
