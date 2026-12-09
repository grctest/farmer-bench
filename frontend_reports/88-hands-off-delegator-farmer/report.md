# The hands-off delegator farmer

## Verdict
**Playable with manual fallback** - the hierarchy, autonomy, task, and review tools exist and render in Manual, but Guided has no delegation surface and Manual offers no org chart, autonomy dial, task queue, or review workflow beyond individual tool forms.

## Player loop
- Orient: org chart, task queue, delegation status, worker performance, spend authority, owner capacity.
- Hire or promote a foreman, assign direct reports, and set the review threshold plus auto-verify policy.
- Delegate work orders and chores within qualification and spend limits; review only exceptions.
- Coach or warn on drift, reinstruct or refuse tasks, and cover unavailable workers.
- Compare calibrated autonomy with blind trust under the same seed and repeat the cycle.

## Required actions
- Reads/orientation: `get_org_chart`, `get_task_queue`, `get_delegation_status`, `get_worker_performance`, `get_action_capacity`, `get_observation`.
- Hierarchy/policy: `promote_worker`, `assign_report`, `set_autonomy_policy`, `manage_workforce action=spend_limit`.
- Work: `assign_task`, `delegate_work_order`.
- Review/recovery: `verify_task`, `report_task_blocker`, `request_task_clarification`, `refuse_task`, `reinstruct_task`, `coach_worker`, `warn_worker`.
- Advance: `end_phase`, `advance_one_day`.

## UX coverage
| Action | Guided Farm | Manual | AI | Gap |
| --- | --- | --- | --- | --- |
| Org chart | No | Yes (`get_org_chart` inbox) | Partial | No tree view |
| Promote/assign report | No | Yes (manager + worker pickers) | Partial | No Guided path |
| Set autonomy threshold/auto-verify | No | Yes (number + boolean) | Partial | No dial or explanation |
| Delegate work order | No | Yes (worker + work-order pickers) | Partial | No delegation queue |
| Assign task | No | Yes (worker picker) | Partial | No task queue or allowlist context |
| Verify/reinstruct/refuse task | No | Yes (task id typed) | Partial | No review inbox |
| Delegation status/performance | No | Yes (inbox prose) | Partial | No summary card |
| Coach/warn | No | Yes | Partial | No performance trend |
| Fixed-seed replay | No | No | Yes | Human creation exposes only blind seed |

AI note: `/ai` can run an autonomous model with the same tools, but it cannot load this persona prompt or take over the session; there is no AI review assistant in the human dashboard.

## Critical gaps
1. **No Guided delegation surface.** `assign_report`, `set_autonomy_policy`, `delegate_work_order`, `verify_task`, and the review verbs are absent from `action-catalog.ts`. Only the shallow hire/manage/train shells exist.
2. **No org chart or hierarchy view.** `get_org_chart` output is inbox prose; span-of-control, manager seams, and who reports to whom are not rendered.
3. **No autonomy dial.** The review threshold and auto-verify flag are two raw fields in a form. There is no explanation of how the threshold interacts with performance, delegation quality, criticality, or owner supervision.
4. **No task queue or review inbox.** `get_task_queue` is a read; reviewing requires typing a task id into `verify_task`, then separately `reinstruct_task`, `refuse_task`, etc. There is no per-task action row.
5. **Ids are hand-typed.** `taskId` has no entity picker; worker and work-order pickers exist. The queue output must be read and copied.
6. **No delegation status summary.** Review backlog, critical unreviewed work, withheld pay, and performance scores are only in tool text.
7. **No feedback loop for autonomy quality.** Nothing shows whether a threshold change reduced rework or increased withheld wages.

## Recommended UX
- Add a **Delegation card** to Guided: org tree, foreman autonomy slider with auto-verify toggle, review backlog, critical unreviewed count, and delegation quality.
- Render the task queue as rows with Verify, Reinstruct, Refuse, Clarify, and Blocker actions, each prefilled with the task id.
- Show worker performance (reliability, quality, delegation quality) beside the org tree.
- Explain the threshold effect in plain language before saving.
- Add `taskId` to entity options when a task queue exists.
- Add a "hand off the farm" preset or batch that delegates routine chores in one round.

## Priority
**P1** - the persona is playable only by manually stringing together a dozen tools. The Delegation card and task-row actions are the core UX.

## Acceptance script
1. Start Guided Farm; confirm there are no delegation or autonomy actions.
2. Hire a foreman in Guided (empty hire form) or in Manual with `hire_worker role=foreman`.
3. In Manual, run `promote_worker`/`assign_report`, then `set_autonomy_policy` with a threshold and auto-verify.
4. Run `delegate_work_order` for a queued order and `assign_task` for a chore.
5. Run `get_task_queue`; copy a task id into `verify_task`; then run `reinstruct_task`, `refuse_task`, `coach_worker`, and `warn_worker`.
6. Run `get_org_chart` and `get_delegation_status`; confirm everything is inbox prose.
7. Open `/ai` and launch a run; confirm no persona prompt or delegation cockpit exists.

## Core dependencies (out of scope)
- No core tool is missing: the hierarchy, autonomy, delegation, task lifecycle, review, coaching, and status tools all exist in `src/farmbench`.
- Known core issue from the scenario notes (not a frontend fix): D-01 delegated-task review outcomes never feed `verificationRankabilityConsequence`, so blind trust stays rankable.
