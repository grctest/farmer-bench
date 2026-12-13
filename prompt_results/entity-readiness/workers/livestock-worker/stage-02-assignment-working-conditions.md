# Stage 2 - Best and worst assignment and working conditions

Stage verdict: **Partially functional**.

Specialty-matched standing duties are the best assignment and are gated on real skill and
specialty checks; stale bedding, sub-skill health work and repeated night work are the worst and
each has a consequence. But the `night_work` exposure is not phase-bound (LW-04) and duty hours
escape the daily band (LW-03).

## Trace

| Concern | Evidence (source-verified) |
|---|---|
| Best assignment | `setStandingDuty` accepts feed, water, bedding, clean, vaccinate, deworm, foot_trim, shear, inspect, dispose, vet and more (`isCareTask`) - [[src/farmbench/engine/care.ts#CARE_TASKS]] (25-43); [[src/farmbench/engine/workforce.ts#setStandingDuty]] (312-390). |
| Skill/specialty gate | [[src/farmbench/engine/workforce.ts#careTaskBlocker]] (247-272): `SKILL_REQUIRED_FOR_CARE_TASK` (0.5 for vaccinate/deworm/foot_trim/shear/vet), `SPECIALTY_FOR_CARE_TASK` (stockperson), `workerAvailable`; rejections carry `SKILL_TOO_LOW`/`SPECIALTY_REQUIRED`/`OPERATOR_EXHAUSTED` and an enabling tool. |
| Duty status | [[src/farmbench/engine/workforce.ts#DutyCompletionRecord]] (148-157) `present \| late \| no_show`, written by [[src/farmbench/engine/workforce.ts#advanceStandingDuties]] (662-822) from [[src/farmbench/engine/task-assignments.ts#rollTaskAttendance]] and `noShowProbFor`. |
| Status is consequential | no_show/late dock pay (`unpaidCents` = full/half day pay), morale (-5/-2) and reliability (-0.05/-0.02) (732-800). |
| Stale bedding > 7 days | [[src/farmbench/engine/care.ts#careStatus]] adds 0.25 health penalty/day when `lastBeddingDays > 7` (410-420); [[src/farmbench/engine/care.ts#beddingStalenessPenaltyPerDay]] (467-474) is applied by the livestock tick at [[src/farmbench/engine/livestock-tick.ts]] 570-579 (`beddingCarePenalty` on Night only, then `carePenalty` into health). |
| Bedding reaches welfare too | litter welfare bedding score 3/10 when stale - [[src/farmbench/engine/livestock-welfare.ts#herdWelfare]] (150-156); dairy mastitis pressure - [[src/farmbench/engine/dairy-operations.ts#mastitisRiskFromBedding]] (1077-1120); cold-wet newborn via `beddingDryFor` - [[src/farmbench/engine/livestock-husbandry.ts#beddingDryFor]] (785-791). |
| Night work exposure | `assign_task` increments `nightWorkExposure` and seam `nightExposureCount` (labor.ts:1392-1417); the Night pass charges 5 fatigue per exposure and burns one recovery night - [[src/farmbench/engine/labor-system.ts#createLaborSystem]] (1157-1186) and `nightFatigueAfterRecovery` (100-110). |

## Findings

- **LW-04 (Low)** - the 1.25x night premium (`TASK_KIND_SPECS.night_check.nightPremiumMultiplier`,
  task-assignments.ts:63-78, applied at 1076-1080) and the `night_work` exposure are applied with no
  phase check, and `workWindowOperationForOrder('night_work')` resolves to the generic `outdoor`
  window (work-windows.ts:331-338).
- **LW-03 (Medium)** - duty hours are not checked against the 1.5x shift cap and are combined with
  order hours by `max`, not sum.
- Note: the prompt expects stale bedding to act through `runNightDomainPasses`; it actually acts
  through the `livestock` tick system (CANONICAL_SYSTEM_ORDER slot 5, tick.ts:44), which runs
  before `labor` (slot 9). Same consequence, different caller.
