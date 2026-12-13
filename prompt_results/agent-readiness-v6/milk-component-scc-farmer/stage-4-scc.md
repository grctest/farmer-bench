# Stage 4 - SCC

Do `schedule_health_programme kind=scc`, `run_herd_diagnostic kind=scc`, result consumption, mastitis treatment, discount/premium/rejection thresholds and caller skill trust work?

Evidence class: **source-verified**. Runtime **not re-probed**.

## Trace

| Gate | Tool/action | Engine | Persisted | Observation | Ledger | Exact symbol | Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Schedule | `schedule_health_programme herdId kind=scc` | `scheduleHealthProgramme`: one record per kind, cap `MAX_HEALTH_TASKS_PER_HERD`, due now | `herd.healthProgramme.tasks` | `get_herd_health_status`, due alerts | free | `src/farmbench/engine/herd-health-programme.ts#scheduleHealthProgramme`, `#HEALTH_TASKS` | source-verified |
| Run | `run_herd_diagnostic herdId kind=scc operatorId` | `runHealthDiagnostic(...)`: skill from `routineOperatorSkill(state, operatorId)`, not from the caller arg | task result + herd SCC | result `{scc, mastitis}` | diagnostic fee posted | `src/farmbench/tools/registry/herd-health.ts#herdHealthToolEntries`, `src/farmbench/engine/herd-health-programme.ts#runHealthDiagnostic` | source-verified |
| Caller skill | `operatorSkill` argument | ignored and echoed: `ignoredArgs: ['operatorSkill']` | - | - | - | `src/farmbench/tools/registry/herd-health.ts` | source-verified |
| Result consumption | - | `measuredScc = round(80 + result*420)`; `mastitis = measuredScc > 250`; on mastitis `scc = mastitisSccUplift(herd.scc,1)`, `mastitis+1`, and a milk-discard treatment is recorded | `herd.scc`, `herd.mastitis`, `herd.treatments` | mastitis flag in status | withdrawal blocks milk sale | `src/farmbench/engine/herd-health-programme.ts` lines 289-320 | source-verified |
| Thresholds | outlet gate | `MILK_SCC_THRESHOLDS` = `{elevated:200, mastitis:250, limit:400}`; `milkAndBlock` dumps above 400; `milkGrade` marks elevated above 200 | - | - | - | `src/farmbench/engine/dairy-operations.ts#MILK_SCC_THRESHOLDS`, `#milkAndBlock`, `#milkGrade` | source-verified |
| Treatment | `manage_dairy action=treat_mastitis` | clears mastitis and raised SCC, posts a withdrawal | `herd.mastitis`, `herd.scc`, `herd.treatments` | `get_dairy_status` hold | vet fee | `src/farmbench/tools/registry/animal-care.ts#animalCareToolEntries` | source-verified |

## Assessment

SCC diagnostics are paid, skill-gated from state, mutate the herd SCC/mastitis, and a mastitis result opens a real withdrawal that blocks sale; treatment is priced and clears it. Caller skill is never trusted. Thresholds are shared between collect (400), sale (400) and grade (200). No finding at this stage.
