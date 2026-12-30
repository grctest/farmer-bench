# Stage 02 — Best and worst assignment and working conditions

Prompt section 3.2.

Evidence class: **source-verified** (plus committed-artifact test expectations).

## Evidence matrix

| Check | Result | Symbol | Evidence |
|---|---|---|---|
| Best assignment | skilled (≥0.5), rested, non-injured hand with `specialty='milker'` binds the collect; `workerSkillFactor` prices skill | `engine/scheduler/index.ts#operatorQualifiedForOperation`; `engine/workforce.ts#workerSkillFactor` | source-verified |
| Worst: sub-0.5 | `setWorkerSpecialty` → `SKILL_TOO_LOW`; `operatorQualifiedForOperation` also refuses `skill < 0.5` independently of the seam | `engine/workforce.ts#setWorkerSpecialty`; `engine/scheduler/index.ts#operatorQualifiedForOperation` | source-verified |
| Worst: unassigned specialty | `collect` returns `SPECIALTY_REQUIRED` (`requiredSpecialty: 'milker'`, `enablingTool: 'manage_workforce action=specialty'`) — no silent default | `tools/livestock/registry-livestock.ts#queuedMilkingRejection` | source-verified |
| Worst: missed schedule | Night records `missedMilkings = milkings - sessionsDone` | `engine/livestock-tick.ts` (dairy branch) | source-verified |
| Fatigue tracked | `updateWorkerDay` adds `fatigueGainForHours(hoursWorked)`; Night recovers 12 points | `engine/labor.ts#updateWorkerDay`, `#fatigueGainForHours`; `engine/labor-system.ts#createLaborSystem` | source-verified |
| Fatigue actually moves | `fatigueGainForHours = 5*max(0,hours-8)` → 0 for a 2×/3× 40-cow parlour day (5–7.5 h) | `engine/labor.ts#fatigueGainForHours` | source-verified |
| Availability gate | `workerAvailable` covers injury, illness, time off, fatigue < 90 and `hours <= shiftHours * 1.5` | `engine/labor.ts#workerAvailable` | source-verified |
| Daily cap | `workerWithinDailyShiftCap` bounds the whole scheduled day (1.5× shift), shared with chores and work orders | `engine/labor.ts#workerWithinDailyShiftCap` | source-verified |
| Committed acceptance | injured milker → `WORKER_UNAVAILABLE`, rested replacement succeeds; fatigue 95 → `WORKER_UNAVAILABLE` with `rest_worker` | `tests/unit/entity-readiness/workers-milker.test.ts` (MK-03) | committed-artifact |

## Findings

- **MILK-08 (Medium):** fatigue never accrues from parlour work for realistic
  herd sizes, so the fatigue half of the "working conditions" is inert.
- **MILK-02 (Medium):** specialty read from the seam only.

## Stage verdict

**Functional for gating; fatigue is tracked but does not accrue** from the
milking loop itself.
