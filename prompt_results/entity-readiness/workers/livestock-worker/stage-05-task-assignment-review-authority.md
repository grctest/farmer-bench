# Stage 5 - Task assignment and review/delegation authority

Stage verdict: **Partially functional**.

One-off chores bind through `TASK_KIND_SPECS`/`planChore`, are persisted as tickets and are subject
to Night closure and foreman review. Standing duty rounds are not tickets at all, so none of the
review machinery reaches them.

## Trace

| Concern | Evidence (source-verified) |
|---|---|
| Chore specs | [[src/farmbench/engine/task-assignments.ts#TASK_KIND_SPECS]] (59-150): `night_check` 2 h/min 0.3/critical/1.25x, `lambing_watch` 4 h/min 0.6/critical/1.25x, `feeding_assist`, ... |
| Binding | `planChore` validates skill, specialty, escalation contact, daily cap and rolls attendance (886-1125); `assign_task` persists `TaskAssignmentState` (labor.ts:1277-1380). |
| Foreman allowlist | [[src/farmbench/engine/delegation.ts#FOREMAN_TASK_ALLOWLIST]] (524-534): `feeding_assist` delegable; `night_check`/`lambing_watch` are not (`FOREMAN_NOT_AUTHORISED`, labor.ts:1226-1233). |
| Review | [[src/farmbench/engine/delegation.ts#verifyTask]] reviews lifecycle tickets; [[src/farmbench/engine/delegation.ts#advanceDelegationNight]] fails critical unreviewed work closed (423-520). |
| Duty rounds | [[src/farmbench/engine/workforce.ts#advanceStandingDuties]] records `DutyCompletionRecord` directly (662-822); no ticket, `reviewState`, `workQuality` or `verifyTask` path. |

## Findings

- **LW-02 (Medium)** - duty rounds bypass the review lifecycle entirely; the only manager input is
  rebooking the duty. A health-sensitive `vaccinate`/`vet` round has no owner/foreman review, while
  the equivalent `assign_task` chore would be critical and auto-fail if unreviewed.
- Confirmations: a rejected chore does roll back before hours are consumed - `planChore` returns
  the error before `appendTaskAssignment`, and the chore-hours seam is written only after a
  successful plan (labor.ts:1367-1387). `feeding_assist` is delegable; night stock work is not.
