# Stage 2 — Best and worst assignment and working conditions

**Verdict: Partially functional (source-only).**

The skill floor is enforced at assignment and a missing specialty produces a specific rejection (never a silent default) on the care/chore/duty paths. Fatigue, injury, illness and approved leave are tracked on the underlying worker and gate availability. The worst-condition paths that involve *direct* husbandry tools or mustered herd work can still run without a specialized hand (STK-02, STK-03), and a unavailable sole assignee leaves the roster stuck (recoverable only by re-rostering).

## Evidence matrix

| Condition | Gate / outcome | Exact symbol | Evidence |
|---|---|---|---|
| Skill < 0.5 assignment | `SKILL_TOO_LOW` at `setWorkerSpecialty` | `workforce.ts:1139`, `WORKER_SPECIALTIES.stockperson.minSkill` | source-verified |
| Missing specialty on care task (`husbandry_task`) | `PRECONDITION_FAILED` with `reason: 'stockperson specialty required for <task>'` and `enablingTool: 'manage_workforce'` | `tools/registry/animal-care.ts:462-486` (`SPECIALTY_FOR_CARE_TASK`) | source-verified |
| Missing specialty on roster/round | `SPECIALTY_REQUIRED` + `enablingTool: 'manage_workforce'` | `careTaskBlocker` (`workforce.ts:333-378`) | source-verified |
| Missing specialty on stock chore (`assign_task`) | `OPERATOR_NOT_QUALIFIED` with `requiredSpecialty: 'stockperson'`, `enablingTool: 'manage_workforce'` | `planChore` (`task-assignments.ts:1017-1035`) | source-verified |
| Missing specialty on `manage_herd_work` mutating action | `OPERATOR_NOT_QUALIFIED` only when `operatorId` is explicitly named and not stockperson | `tools/registry/herd-work.ts:150-166` (`stockOperatorQualified`) | source-verified (bypass: STK-03) |
| Missing specialty on `run_herd_diagnostic` | `OPERATOR_NOT_QUALIFIED` + `manage_workforce` | `tools/registry/herd-health.ts:66-88` | source-verified |
| Rested / exhausted boundary | `workerAvailable` (fatigue < 90, hours ≤ shift×1.5, no injury/illness/time-off, employed) | `labor.ts:518` | source-verified |
| Fatigue accrues | `updateWorkerDay` (`fatigueGainForHours = 5*(hours-8)` capped at 100; Night recovery 12) | `labor.ts:178`, `labor.ts:170`, `labor-system.ts:604-620` | source-verified |
| Best assignment (skilled, rested, consistent duties) | higher chance of `present`, no `NEEDS_SUPERVISION` for night chore, higher `workerSkillFactor` at harvest/milking (not at care) | `task-assignments.ts:983-1000`, `task-assignments.ts:61-71` | source-verified |
| Worst assignment (sub-0.5 worker) | blocked at assignment; cannot be assigned stockperson | `workforce.ts:1139` | source-verified |
| Worst path (unassigned specialty on stock operation) | blocked on care/chore paths; **not** blocked on `manage_livestock` husbandry tools | STK-02 / STK-03 | source-verified |
| Missed `night_check` because worker is sub-0.8 | promoted to a `NEEDS_SUPERVISION` requirement (a named escalation contact is needed) | `task-assignments.ts:971-1000` | source-verified |

## Notes

- There is no separate stockperson "best/worst" wage: the role band drives pay.
- `workerAvailable` uses the requested hours (`CARE_TASK_SPECS[task].hours` on the duty path, the chore's hours on the chore path), so a long task is gated out by shift cap.
- The "missed quarantine/movement checks" worst case has no dedicated duty model (STK-07); the standstill gate is enforced on sale/movement (`arrivalStandstill`, `livestock-movements.ts`, `livestock-health.ts#checkLivestockSaleAllowed`) and surfaced as alert `biosecurity:standstill:<herd>` with tool `get_livestock_movements`.