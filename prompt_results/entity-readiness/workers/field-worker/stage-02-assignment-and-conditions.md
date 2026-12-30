# Stage 02 — Best and worst assignment and working conditions

## Scope

Best: crop work orders, scouting, irrigation and harvest support above
`FIELD_WORK_MIN_SKILL = 0.5` with clear instructions. Worst: sub-skill work, vague
instructions during the ramp (1.5× hours), and hours beyond 8 that drive fatigue. Verify the
skill gate is enforced at work-order binding, instruction clarity is a real input to the
hours multiplier, and fatigue follows `5 × max(0, hours − 8)`.

## Evidence matrix

| Claim | Tool/symbol | Where | Result | Evidence |
|---|---|---|---|---|
| `FIELD_WORK_MIN_SKILL = 0.5` published once | `labour-ramp.ts#FIELD_WORK_MIN_SKILL` | 14 | pass | source-verified |
| chore spec floor | `TASK_KIND_SPECS.scouting_transect / parts_run / forage_cut_check / spray_guard / harvest_support` all `minSkill: FIELD_WORK_MIN_SKILL` | `task-assignments.ts:54` | pass | source-verified |
| work-order binding floor | `operatorQualifiedForOperation`: `worker.skill < FIELD_WORK_MIN_SKILL → false` | `scheduler/index.ts` | pass | source-verified |
| vague instruction surcharge | `VAGUE_HOURS_MULTIPLIER = 1.5`; `effectiveHours *= VAGUE_HOURS_MULTIPLIER` in `planChore`; `clarityFactor` in `capacityResourcesForState` | `task-assignments.ts`, `scheduler/capacity.ts` | pass | source-verified |
| vague score real input | `scoreTaskInstruction` (`instructionText`) → `quality: 'vague'` | `task-assignments.ts` | pass | source-verified |
| fatigue formula | `fatigueGainForHours(hours) = min(100, 5 * max(0, hours - 8))` | `labor.ts:170` | pass | source-verified |
| fatigue applied to chore | `planChore` → `fatigueGain = fatigueGainForHours(effectiveHours)` then `updateWorkerDay` | `task-assignments.ts`, `labor.ts` | pass | source-verified |
| dissatisfaction / effort: extra hours above shift accrue overtime | `overtimeHours = max(0, effectiveHours - shiftHours)` × 1.5 | `planChore` | pass | source-verified |

## Trace

- **Exposed:** `assign_task` (order 49.5) enumerates 15 chore kinds including
  `scouting_transect`, `spray_guard`, `harvest_support`.
- **Reachable:** `available` requires ≥1 employed worker and external labour allowed.
- **Executed:** `planChore` → `rollTaskAttendance` → `updateWorkerDay` →
  `recordOperatorHoursWorked` + chore seam.
- **Effective:** `WorkerState.fatigue` and `payAccruedCents` grow; more hours cost more
  pay/fatigue; the vague surcharge is charged to the worker's effective hours.
- **Observable:** readiness publishes `fatigue`, `lastHoursWorked`, `hoursUsedToday`.

## Findings

- None at this stage.

## Verdict

**pass** (source-verified).

## Metadata

Seed none; ruleset standard; opening `standard`; horizon 365 days (source only).
