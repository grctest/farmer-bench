# No free skilled work

## Scope

A fatigued or unramped worker must not complete a qualified operation at full effect.

## Design anchors

- `lat.md/machinery-labor.md#Labor` — skill, specialty, fatigue and onboarding factors gate assignment and settle through the same seams.
- `lat.md/machinery-labor.md#Worker skill, authority, and standing rosters` — specialties and skill floors.
- `lat.md/machinery-labor.md#Hiring, morale, and comp` — the `1.25` onboarding hours multiplier and `0.5` field-skill floor.
- Source: `src/farmbench/engine/labor.ts#workerAvailable` (line 518); `src/farmbench/engine/labour-ramp.ts#onboardingHoursFactorForWorker` (line 87); `src/farmbench/engine/task-assignments.ts#planChore` (line 897), `#SPECIALTY_TASK_REQUIREMENTS` (line 449), `#specialtySkillFactor` (line 461); `src/farmbench/engine/scheduler/index.ts#operatorQualifiedForOperation` (line 275); `src/farmbench/engine/workforce.ts#workerSkillFactor` (line 1342); `src/farmbench/engine/crop-completion-harvest.ts:1464`.

## What the probe showed

### Fatigued hand

- At fatigue `90`, `workerAvailable` is false, `assign_task` returns `OPERATOR_EXHAUSTED` with `enablingTool: "rest_worker"`, `get_action_capacity.bindableCrew` drops from 2 to 1, and `operatorQualifiedForOperation(..., 'till')` is `false`.
- At fatigue `88` (the 12 h/day plateau, see [01-fatigue-accumulation.md](01-fatigue-accumulation.md)), the hand is still available and completes the full 12 h `water_round` chore. `workerSkillFactor` at fatigue 90 is `0.828` against `1.035` rested (a ~20% harvest-grading debit), but that is a quality debit, not a refusal.
- Conclusion: the `90` lockout is real, but because normal 12 h daytime work never climbs past 88, no fatigue refusal is ever reached; the fatigue penalty only applies to grading for high-fatigue workers.

### Unramped hand

- A skill-0.5 hire on day 1 (calving window) has `onboardingRampDays = 16`; an 8 h chore is charged as `10` effective hours and `22,000c` instead of `8` h / `16,000c`. On day 17, `rampDaysRemaining = 0` and the same request is `8` h / `16,000c`.
- Capacity is reduced while ramping (`effectiveCrewHoursFactor = 0.8`).
- The ramp does **not** enter `workerSkillFactor`: a new skill-0.5 hand scores `0.985`, a rested skill-1 hand `1.035`, while a skilled hand at fatigue 88 scores roughly `0.84`. The ramp's only effects are extra hours charged and lower crew capacity (see F4).

### Qualified operation / specialty

- `planChore` explicitly enforces `SPECIALTY_TASK_REQUIREMENTS` only for the `stockperson` grade (`task-assignments.ts:1017-1027`); other kinds (`spray`, `spray_guard`, `harvest_support`, `ditch_mowing`, `milking`, `flower_cut`) are graded through `specialtySkillFactor` rather than refused. In the probe an unspecialised `field` worker completed a `ditch_mowing` chore at full 8 h / 16,000c (`OK`), which matches the source comment ("other entries adjust grading through specialtySkillFactor").
- `spray` additionally requires the earned spray certifications in `planChore`; the spray path is therefore gated, while `ditch_mowing` is a grading penalty only.
- Work-order dispatch applies the mapped specialty check in `operatorQualifiedForOperation` (`scheduler/index.ts:275`), so machine operations on work orders are gated by specialty.

## Status

- Evidence class: `source-verified` and `runtime-probed` (seed 1)
- Outcome: **fatigued hands are refused at 90 and unramped hands pay 1.25x hours; finding F1 means a full-time 12 h hand never reaches 90, and finding F4 means the ramp does not reach harvest grading.** The `ditch_mowing` specialty result is documented behaviour rather than a broken gate (the gate is stockperson-specific by design).
