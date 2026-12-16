# Stage 2 - Reachable

**Gate:** availability, prerequisites, capacity, cash and enabling tools allow a correct agent.

| Check | Evidence | Class |
|---|---|---|
| Specialty floors | milker 0.5, stockperson 0.5 (`src/farmbench/engine/workforce.ts:39-46`) enforced by `setWorkerSpecialty` (`:1002`) and `SPECIALTY_FOR_OPERATION` | source-verified |
| Standing duty kinds | duty set includes feed/water/bedding/clean/vaccinate/deworm/foot_trim/shear/inspect/dispose/vet (`src/farmbench/engine/care.ts:21`, `:177`) | source-verified |
| Duty status vocabulary | `'present' | 'late' | 'no_show'` (`src/farmbench/engine/workforce.ts:154`) | source-verified |
| Muster nights defined | `night_check`, `lambing_watch` in `TASK_KIND_SPECS` (`src/farmbench/engine/task-assignments.ts:57-65`) | source-verified |

Trace: tools `manage_workforce` (roster/run_round), `assign_task` · registry workforce/labor · availability employed worker · handler `setStandingDuty`/`runDutyRound` · Night `advanceStandingDuties` · persisted duty records · observation duty gaps · ledger wages · symbols `setStandingDuty`, `advanceStandingDuties` · source-verified.

Assessment: Pass.
