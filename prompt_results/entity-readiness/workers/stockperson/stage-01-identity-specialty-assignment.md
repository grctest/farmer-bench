# Stage 1 — Identity, specialty definition and assignment

**Verdict: Fully functional (source-only).**

`stockperson` is a specialty, not a role string: it is defined once in `WORKER_SPECIALTIES` with the published label "Stock handling and health" and `minSkill 0.5`. It is assigned to an employed worker through `manage_workforce action=specialty` (or in the same call as `action=hire`), persisted on the worker seam, and consumed by the care-task and stock-chore gates. No hire path can create a `stockperson` role and no stockperson wage band exists.

## Evidence matrix

| Gate | Public tool/action | Registration & availability | Handler → engine mutation | Persisted state | Observation | Evidence |
|---|---|---|---|---|---|---|
| Specialty defined once | (read via `manage_workforce action=status`) | `src/farmbench/engine/workforce.ts:42` `WORKER_SPECIALTIES.stockperson` (label "Stock handling and health", `minSkill 0.5`); closed by `isWorkerSpecialtyId` | — | constant | status returns `minSkill: 0.5` | source-verified |
| Assignment action | `manage_workforce action=specialty` (`workerId`, `specialty`) | `src/farmbench/tools/registry/workforce.ts:37` single entry, phase `M/A/E`, no `available` predicate → always provider-visible; schema admits `workerId`/`specialty` via `fallbackArgKeysFor` | `setWorkerSpecialty` (`src/farmbench/engine/workforce.ts:1139`) | `workerSeams[].specialty` via `upsertWorkerSeam` | `manage_workforce action=status`; observation `crewReadiness[].specialty` (`observe-views.ts:7198`) | source-verified |
| Skill floor enforced at assignment | same | — | `setWorkerSpecialty` returns `SKILL_TOO_LOW` when `worker.skill < 0.5`; `UNKNOWN_WORKER`, `WORKER_NOT_EMPLOYED`, `VALIDATION_ERROR` for unknown specialty | no seam write on rejection | rejection data echoes `workerId`/`specialty` | source-verified |
| Single-action hire + specialty | `manage_workforce action=hire` with `specialty` | reuses `hire_worker` entry | `workforce.ts` hire handler calls `setWorkerSpecialty`; on failure returns the **pre-hire** state (no worker, no cash) | seam written only on success | `data.specialty` echoed | source-verified |
| Not a role string | `hire_worker` role vocabulary | `WorkerRole = operator|field|livestock|logistics|foreman` (`labour-management.ts:124`) | `ValidRoles` check in `registry/labor.ts` | `worker.role` never `stockperson` | — | source-verified |
| No separate wage band | — | `ROLE_WAGE_BAND` (`labour-management.ts:134`): operator→machinery, field→field, livestock→livestock, logistics→logistics, foreman→machinery | pay flows from the role band via `settleWorkerPay` | `hourlyWageCents` | `crewReadiness[].hourlyWageCents` | source-verified |
| Gates that consume the specialty | care tasks; stock chores; herd work; herd diagnostics; species chores; routine procedures | see below | see below | — | — | source-verified |
| `SPECIALTY_FOR_CARE_TASK` | `husbandry_task`, `manage_workforce roster/run_round` | `workforce.ts:126`: vaccinate, deworm, foot_trim, vet, inspect, shear → `stockperson`; flower_cut → `flower_cutter` | `careTaskBlocker` (`workforce.ts:354`) and `husbandry_task` inline gate | — | `PRECONDITION_FAILED`/`SPECIALTY_REQUIRED` with `enablingTool: manage_workforce` | source-verified |
| `SPECIALTY_TASK_REQUIREMENTS` | `assign_task` | `task-assignments.ts:449`: night_check, lambing_watch, feeding_assist → `stockperson`; spray/spray_guard → spray_hand; harvest_support/ditch_mowing → machine_operator; milking → milker; flower_cut → flower_cutter | `planChore` checks `requiredSpecialty === 'stockperson' && assignedSpecialty !== requiredSpecialty` → `OPERATOR_NOT_QUALIFIED` | task assignment record | `crewReadiness[].stockChoresQualified` | source-verified |
| `SPECIALTY_FOR_OPERATION` | scheduler work orders | `scheduler/index.ts:249` has **no** `stockperson` entry (documented by `specialtyNote` in `observe-views.ts:7200`: "stockperson binding is governed by SPECIALTY_TASK_REQUIREMENTS and SPECIALTY_FOR_CARE_TASK, not a work-order specialty map") | `operatorQualifiedForOperation` unmapped `herd_work` binds on field skill only (see STK-03) | — | `specialtyNote` published | source-verified |
| Route to skill: `routine-husbandry` | `manage_herd_work`, `species_chore` | `routine-husbandry.ts:128` `ROUTINE_HUSBANDRY_SPECIALTY = 'stockperson'` | `stockOperatorQualified` | — | `OPERATOR_NOT_QUALIFIED` + `manage_workforce` | source-verified |
| Route to skill: herd diagnostics | `run_herd_diagnostic` | `tools/registry/herd-health.ts:78` rejects a named non-stockperson operator | `runHealthDiagnostic` | health programme record | `OPERATOR_NOT_QUALIFIED` + `manage_workforce` | source-verified |

## Complete trace notes

- `setWorkerSpecialty` refuses non-employed workers and refuses any skill `< WORKER_SPECIALTIES[specialty].minSkill`; it writes `workerSeams[].specialty` and nothing else.
- `manage_workforce action=hire` executes the priced `hire_worker` handler first and then assigns the specialty; the failure branch returns the original `state`, so a skill-below-floor combined hire cannot leave a paid worker with a specialty.
- There is no separate stockperson wage band: a `livestock` worker assigned `stockperson` is paid from the `livestock` band. `settleWorkerPay` pays `worker.hourlyWageCents` from that band.
- `SPECIALTY_FOR_OPERATION` intentionally has no stockperson entry; stock work is bound via `SPECIALTY_TASK_REQUIREMENTS` (chores) and `SPECIALTY_FOR_CARE_TASK` (care). The one gap created by that design is the `herd_work` work order (STK-03).

## Gaps recorded

- STK-03 (High): un-specialised `herd_work` work-order binding / empty-`operatorId` bypass.
- STK-02 (High): direct `manage_livestock` health actions bypass the specialty gate.