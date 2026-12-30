# Stage 5 — Task assignment and review/delegation authority

**Verdict: Partially functional (source-only).**

Stock chores bind through `TASK_KIND_SPECS` and `SPECIALTY_TASK_REQUIREMENTS` inside `planChore`; a worker without the stockperson specialty is refused with `OPERATOR_NOT_QUALIFIED` before any attendance roll, so a rejected chore neither fabricates a health outcome nor consumes supplies. `delegateWorkOrder` records a chosen hand on a queued order and `verifyTask` routes failed-critical review under owner/foreman authority. Herd-health results delivered through `manage_herd_work`/`manage_livestock` are not task tickets, so the review path does not cover them (and the stockperson specialty is bypassable there — STK-02/STK-03).

## Evidence matrix

| Step | Tool / symbol | What it does | Evidence |
|---|---|---|---|
| Chore spec table | `TASK_KIND_SPECS` (`task-assignments.ts:54`) | `night_check` (2 h, minSkill 0.3, critical, escalationBelowSkill 0.8, nightPremium 1.25), `lambing_watch` (4 h, 0.6, critical, 0.8, 1.25), `feeding_assist` (1.5 h, 0.3); all three map to `stockperson` | source-verified |
| Assignment gate | `assign_task` → `planChore` (`task-assignments.ts:897`) | specialty gate for `stockperson`; skill gate; availability; daily shift cap; escalation contact for `night_check` below 0.8; attendance roll | source-verified |
| Rejected binding is side-effect free | `planChore` | returns `{ ok: false }` before any care task, attendance or supply write | source-verified |
| Work-order delegation | `delegate_work_order` → `delegateWorkOrder` (`delegation.ts:845`) | org-tree check, foreman operation allowlist, spend authority (`withinSpendAuthority` / `APPROVAL_REQUIRED`), optional `isQualified` predicate, records operator on the queued order | source-verified |
| Operation qualification | `operatorQualifiedForOperation` (`scheduler/index.ts:275`) | employed, role blocklist, availability, shift cap, field skill, `SPECIALTY_FOR_OPERATION` mapping, spend authority, spray certs, CDL; `herd_work` is unmapped | source-verified |
| Review authority | `verify_task` → `verifyTask` (`delegation.ts:270`) | closed outcome enum; owner unconditional; foreman needs `autoVerify` and `taskReviewScore >= reviewThreshold`; failed-critical override requires `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE` (0.9) | source-verified |
| Wage withholding on failed critical review | `settleWorkerPay` + `failedReviewWithholdingCents` (`labor.ts:402`, `labor.ts:486`) | escrows failed tickets' pay to `withheldPayCents`, notice `CRITICAL_TASK_REVIEW_FAILED` with `enablingTool: 'verify_task'` | source-verified |
| Stock health outcomes not delegated tickets | `manage_herd_work`/`manage_livestock` | drench/trim/vaccinate results are applied directly; no review ticket is created | source-verified |

## Notes

- `delegateWorkOrder` prefers the chosen hand at scheduler dispatch while they stay qualified.
- `herd_work` work orders (created by `scheduleHerdWorkDay`) are bookkeeping anchors; the scheduler leaves them active and the session settles them (`scheduler/index.ts:835`). They are not covered by `SPECIALTY_FOR_OPERATION` (STK-03).
- A rejected binding at `planChore` returns `OPERATOR_NOT_QUALIFIED` and the caller may reassign through `assign_task`/`manage_workforce`.

## Gaps recorded

- STK-02 (High): `manage_livestock` health endpoints are un-gated.
- STK-03 (High): `manage_herd_work` empty-operator bypass and un-specialised `herd_work` binding.