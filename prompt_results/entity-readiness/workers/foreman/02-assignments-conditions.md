# 02 — Best and worst assignment and working conditions

**Stage verdict: Fully functional (source-verified), with one disclosure gap (FOR-02).**

## Trace

| Surface | Gate / behaviour | Symbol |
|---|---|---|
| `assign_task` (chore) → foreman as issuers | Only `FOREMAN_TASK_ALLOWLIST` kinds may be issued by a non-owner manager; anything else returns `FOREMAN_NOT_AUTHORISED`. | `tools/registry/labor.ts:1235`, `delegation.ts#foremanCanAssign` (682-699) |
| Allowlist content | `water_round`, `water_rounds`, `records_filing`, `parts_run`, `forage_cut_check`, `feeding_assist`, `fence_patrol`, `ditch_mowing`, `lane_culvert_check`. | `delegation.ts#FOREMAN_TASK_ALLOWLIST` |
| `delegate_work_order` (operation) | A non-owner manager may not delegate `spray`/`harvest`; returns `FOREMAN_NOT_AUTHORISED` and leaves the order `queued` with `operatorId: null`. | `delegation.ts#delegateWorkOrder:887`, `#FOREMAN_BLOCKED_OPERATIONS:700` |
| Scheduler binding | `operatorQualifiedForOperation` refuses to bind a foreman to any operation for which `foremanCanAssignOrder` is false, even with sprayer/WPS certs and the right specialty. | `scheduler/index.ts:303` (function at 275) |
| Alternate path | `delegate_work_order` qualifies the target through the same `operatorQualifiedForOperation`, so an owner cannot work around the blocklist by targeting a foreman. | `tools/registry/delegation.ts:294-305` |
| Cost of assignment | `assign_task` accrues `plan.payCents` into `payAccruedCents`, adds `plan.fatigueGain` to `fatigue`, and records the task ticket. | `tools/registry/labor.ts:1431-1447` |
| Fatigue / hours at Night | `updateWorkerDay` (`labor.ts:178`) caps fatigue at 100 and applies the shift-hours/overtime rule to work-order hours. | `labor-system.ts` WorkerStatus loop |

## Evidence matrix

| Claim | Evidence class |
|---|---|
| Foreman chore allowlist is enforced in `assign_task` (not a notice) | source-verified |
| Foreman operation blocklist is enforced in both `delegate_work_order` and the scheduler, and cannot be bypassed by certification | source-verified |
| Rejection leaves state unchanged and the order queued | source-verified |
| Hours/fatigue/pay accrue on every accepted chore; work orders settle through `updateWorkerDay` | source-verified |
| Runtime blocked assignment round trip | not re-probed |

## Gaps

- **FOR-02 (Medium):** the allowlist covers chore kinds only and the blocklist covers operations only; there is no foreman *operation* allowlist, and the observation publishes the two lists without stating which tool each governs. A foreman may therefore direct any work-order operation except spray/harvest.
- **FOR-09 (Low):** `FOREMAN_NOT_AUTHORISED` is returned with no `enablingTool`/retry hint (unlike `OPERATOR_EXHAUSTED`, `APPROVAL_REQUIRED`, etc.).
