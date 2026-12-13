# Stage 2 - Specialties

Goal: `manage_workforce action=specialty` with a closed specialty id and worker id; skill floors, rejection recovery through `train_worker`, and the specialty's real effect on qualified assignment, scheduler capacity and harvest quality.

## Fixed setup

Seed `1`, `realism_v1`, canonical opening, 365 days. No probe run: runtime not re-probed.

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Closed specialty set | `src/farmbench/engine/workforce.ts#WORKER_SPECIALTIES` (`:38-45`): milker/stockperson floor 0.5, machine_operator/spray_hand/flower_cutter 0.6; `isWorkerSpecialtyId` (`:50-53`) | source-verified |
| Assignment handler | `workforce.ts:213-234` -> `setWorkerSpecialty` (`:958-979`) | source-verified |
| Employment gate | `setWorkerSpecialty` refuses a non-employed worker `WORKER_NOT_EMPLOYED` (`:966-967`) | source-verified |
| Skill floor | refused `SKILL_TOO_LOW` below the published floor (`:970-972`) | source-verified |
| Recovery hint | none in the `SKILL_TOO_LOW` result (`:970-972`); the tool adds none (`workforce.ts:229-233`) - F-CW-04 | source-verified |
| Training recovery | `train_worker` (`src/farmbench/tools/registry/labor-training.ts#laborTrainingToolEntries`) gains +0.1 skill for a posted fee (`:115-160`) | source-verified |
| Care-task qualification | `careTaskBlocker` (`workforce.ts:246-274`) requires the mapped specialty for vaccinate/deworm/foot_trim/vet/inspect/shear/flower_cut (`SPECIALTY_FOR_CARE_TASK`, `:123-133`) and the skill floor (`SKILL_REQUIRED_FOR_CARE_TASK`, `:103-112`) | source-verified |
| Scheduler qualification | `operatorQualifiedForOperation` (`src/farmbench/engine/scheduler/index.ts:331-397`) requires `SPECIALTY_FOR_OPERATION[operation]` and the specialty skill floor (`:355-375`) | source-verified |
| Named safety certificate | only `spray` requires `sprayer_applicator` + `wps_handler` (`:379-385`); haul checks a CDL gate (`:386-400`); machine operations (combine, tractor, tillage) require no certificate - F-CW-01 | source-verified |
| Harvest quality effect | `workerSkillFactor` (`workforce.ts:1157-1177`) uses skill, performance and fatigue - not specialty - and is consumed by harvest settlement | source-verified |
| Capacity effect | specialties raise qualification, not crew slot counts; slots come from `capacityResourcesForState` (`src/farmbench/engine/scheduler/capacity.ts`) | source-verified |

## Trace

Tool -> `setWorkerSpecialty` -> `upsertWorkerSeam({specialty})` -> `workerSeams` -> care-task `careTaskBlocker`, scheduler `operatorQualifiedForOperation`, spray-duty booking. The specialty changes who may bind what work; it does not itself change crew slots or harvest grade. The gap is that a `machine_operator` with the floor skill is enough for combine/tractor work, with no named safety certificate.

## Verdict

Partially functional (source-verified). Specialty assignment and its qualification effects are live; the safety-certificate leg is missing for machine operations.
