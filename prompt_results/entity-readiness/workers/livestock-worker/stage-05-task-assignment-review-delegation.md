# Stage 05 — Task assignment, review and delegation authority

Prompt section 3.5: do standing duties bind through `TASK_KIND_SPECS` and `delegateWorkOrder`,
does `verifyTask` route health-sensitive duties under owner/foreman review where allowed, how
does `FOREMAN_TASK_ALLOWLIST` interact, and does a rejected duty roll back without consuming
hours or minting a completed chore?

## Evidence matrix

| Check | Source behaviour | Symbol | Evidence |
|---|---|---|---|
| Chore specs | `TASK_KIND_SPECS` defines hours, minSkill, `critical`, `escalationBelowSkill`, `nightPremiumMultiplier`, `requiredCertifications` | `task-assignments.ts#TASK_KIND_SPECS` | source-verified |
| Chore binding | `assign_task` runs `planChore` (skill/attendance/work-quality/specialty), then appends a `TaskAssignmentState`; night chores add exposure | `tools/registry/labor.ts` (`assign_task`), `task-assignments.ts#planChore` | source-verified |
| Work-order delegation | `delegateWorkOrder` checks manager supervision, worker employed, fatigue < 90, injury/illness, foreman operation allowlist, spend authority, qualification, then sets `operatorId` | `delegation.ts#delegateWorkOrder` | source-verified |
| Foreman allowlist | `FOREMAN_TASK_ALLOWLIST` = water_round, records_filing, parts_run, forage_cut_check, feeding_assist, fence_patrol, ditch_mowing, lane_culvert_check — **night_check / lambing_watch / vaccinate are not delegable by a foreman**; the owner may assign them | `delegation.ts#FOREMAN_TASK_ALLOWLIST`, `#foremanCanAssign` | source-verified |
| Review authority | `verifyTask`: owner review unconditional; a foreman may review only tasks whose `managerId` is them, needs an autonomy policy (`reviewThreshold`/`autoVerify`) and may re-open a failed critical task only above `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE` | `delegation.ts#verifyTask`, `#FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE` | source-verified |
| Night auto-review | `advanceDelegationNight` auto-verifies (or fails) overdue critical unreviewed tickets according to `nightAutoVerify` | `delegation.ts#advanceDelegationNight`, `#nightAutoVerify` | source-verified |
| Failed critical withholding | a failed critical task stamps `failedCriticalPayCents`; `settleWorkerPay` withholds that amount into `withheldPayCents`; `verify_task` releases it | `delegation.ts#verifyTask`, `labor.ts#settleWorkerPay` | source-verified |
| Rejected duty rollback | a refused `setStandingDuty` / `runDutyRound` returns `state` unchanged; no `pay`, no completion, no care record | `workforce.ts#setStandingDuty`, `#runDutyRound` | source-verified |
| Specialty gating on tasks | `SPECIALTY_TASK_REQUIREMENTS` requires `stockperson` for night_check/lambing_watch/feeding_assist and `milker` for milking; `planChore` reads it | `task-assignments.ts#SPECIALTY_TASK_REQUIREMENTS` | source-verified |

## Notes

- The review path is genuinely authoritative for lifecycle tasks (`TaskAssignmentState`), but
  `verify_task` has **no** path for a standing-duty completion (`DutyCompletionRecord` has no
  status machine to review, no `managerId`, and the manual `run_round` is always `present`).
  A failed health-duty review is therefore impossible to express: the only consequence for a
  rostered health task is attendance-based pay/morale. This is a gap rather than a bug —
  `verifyTask` returns `UNKNOWN_TASK` for a duty id.
- A rejected `manage_workforce roster` write returns the pre-call state (verified: the handler
  spreads the `WorkforceResult.state` which is the input state on failure).
- `FOREMAN_TASK_ALLOWLIST` excludes all health chores, so a foreman cannot assign the
  muster-day tasks; only the owner can.

## Stage verdict

**Functional** (source-verified) for the work-order/lifecycle path; the standing-duty record
has no review surface at all (noted, no finding raised beyond that).
