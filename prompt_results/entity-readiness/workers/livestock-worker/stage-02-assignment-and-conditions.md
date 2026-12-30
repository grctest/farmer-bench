# Stage 02 — Best/worst assignment and working conditions

Prompt section 3.2: best assignment is a specialty-matched standing duty completed on time
with fresh bedding; worst is a sub-skill health task, bedding older than 7 days, and repeated
`night_work`. Verify `WORKER_SPECIALTIES.milker`/`stockperson` minSkill 0.5 is enforced by
`SPECIALTY_FOR_OPERATION`, duty status `present/late/no_show` is real and consequential, and
stale bedding produces a measurable welfare issue through the Night domain pass rather than
only a notice.

## Evidence matrix

| Check | Source behaviour | Symbol | Evidence |
|---|---|---|---|
| Specialty floor (work-order ops) | `SPECIALTY_FOR_OPERATION.milking === 'milker'`; `operatorQualifiedForOperation` requires the mapped specialty (else refuses binding) | `scheduler/index.ts#SPECIALTY_FOR_OPERATION`, `#operatorQualifiedForOperation` | source-verified |
| Specialty floor (duty/task paths) | `SPECIALTY_FOR_CARE_TASK` maps vaccinate/deworm/foot_trim/vet/inspect/shear to `stockperson`; `SPECIALTY_TASK_REQUIREMENTS` maps `night_check`/`lambing_watch`/`feeding_assist` to `stockperson` and `milking` to `milker`; `careTaskBlocker` refuses a mismatched specialty with `SPECIALTY_REQUIRED` + `manage_workforce` | `workforce.ts#SPECIALTY_FOR_CARE_TASK`, `task-assignments.ts#SPECIALTY_TASK_REQUIREMENTS`, `workforce.ts#careTaskBlocker` | source-verified |
| Skill floors | `SKILL_REQUIRED_FOR_CARE_TASK` sets 0.5 for vaccinate/deworm/foot_trim/shear/vet; general care floor 0.3 | `workforce.ts#SKILL_REQUIRED_FOR_CARE_TASK`, `#GENERAL_CARE_MIN_SKILL` | source-verified |
| Duty status | `DutyCompletionRecord.status` is `'present' \| 'late' \| 'no_show'`; seeded by `rollTaskAttendance` from `noShowProbFor` | `workforce.ts#DutyCompletionRecord`, `workforce.ts#advanceStandingDuties`, `task-assignments.ts#noShowProbFor` | source-verified |
| Status consequence | `no_show`: no care stamp, `lastDone` not advanced, full day's pay deducted (`payAccruedCents`), morale −5, reliability −0.05, `DUTY_NO_SHOW` notice. `late`: care performed, stamp advanced, half day's pay deducted, morale −2, reliability −0.02, `DUTY_LATE`. `present`: full completion and stamp | `workforce.ts#advanceStandingDuties` (~line 900–995) | source-verified |
| Stale bedding welfare | `beddingStalenessPenaltyPerDay` returns 0.25/day when `daysSinceBedding > 7`; `livestock-tick.ts` applies it as `beddingCarePenalty` on the Night tick (not gated on feed/water reserves). `mastitisRiskFromBedding` multiplies lactating-cow mastitis incidence | `care.ts#beddingStalenessPenaltyPerDay`, `livestock-tick.ts` (~565, ~1080), `dairy-operations.ts#mastitisRiskFromBedding` | source-verified |
| Visible bedding age | `careStatus` pushes `'bedding'` and `HerdCareObservation.beddingAgeDays` publishes `lastBeddingDays`; due-day interval 7 | `care.ts#careStatus`, `observe-views.ts` (herdCare map) | source-verified |
| Night exposure | `assign_task` for `night_check`/`lambing_watch` increments `worker.nightWorkExposure` and `nightWorkRecoveryDays = 1` on a non-no-show attendance; the next Night pass charges `nightExposureCount * 5` extra fatigue against a 12-point recovery | `tools/registry/labor.ts#laborToolEntries` (~1414), `labor-system.ts#nightFatigueAfterRecovery` | source-verified |

## Notes

- The `milker` specialty has no care-task mapping (`SPECIALTY_FOR_CARE_TASK` has no `milking`
  entry); it gates the `milking` work-order operation and the parlor `collect` path
  (`registry-livestock.ts` requires a `milker` with skill ≥ 0.5). The `stockperson`
  specialty gates every health-sensitive care task and both muster-day chores.
- A wrong-specialty or low-skill roster write is refused before any state change
  (`setStandingDuty` calls `careTaskBlocker` for every assignee).
- `advanceStandingDuties` treats an on-time or late completion identically for the care
  effect; only pay, morale and reliability differ. This is a real, persisted consequence,
  not a notice-only status.

## Stage verdict

**Functional** (source-verified). Status and bedding mechanics are live and consequential.
See LW-01/LW-02 for the standing-duty cost and certification gaps in the same path.
