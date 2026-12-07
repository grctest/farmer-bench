# Stage 2 - Skill gating

Does state-derived operator skill, stockperson specialty, livestock-safety certification and under-skilled rejection recovery work?

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | `manage_livestock` accepts `operatorId`/`operator_id` (`src/farmbench/tools/livestock/registry-livestock-husbandry.ts:1398`). |
| Reachable | Pass | `routineOperatorSkill` reads owner skill 1 for owner/empty, else the worker's stored `skill` (`src/farmbench/engine/routine-husbandry.ts:125-135`). |
| Executed | Pass | Skill is compared to `procedure.minSkill` before cash is taken (`routine-husbandry.ts:236-238`). |
| Effective | Pass | Caller `skill` is ignored and reported as `ignoredArgs` (`registry-livestock-husbandry.ts:1400,1422`). |
| Observable/recoverable | Pass | `SKILL_TOO_LOW` names `enablingTool: train_worker`; `OPERATOR_NOT_QUALIFIED` names `manage_workforce` (`registry-livestock-husbandry.ts:1417-1420`). |
| Settled/durable | Pass | No state change on rejection. |
| Repeatable | Pass | Gate is re-evaluated each call. |

## Trace

- Public tool/action: `manage_livestock` with `action=dehorn|castrate|tag_id|hoof_trim|dental`, optional `operatorId`.
- Registration/availability: `HUSBANDRY_ACTION_HANDLERS` (`registry-livestock-husbandry.ts:1562-1583`).
- Handler: `routineProcedureHusbandry` (`registry-livestock-husbandry.ts:1358`).
- Engine mutation: none on rejection.
- Scheduler/Night caller: none.
- Persisted state/invariants: worker `skill`, `certifications`, `workerSeams.specialty`.
- Observation/alert: rejection data `enablingTool`.
- Ledger/NAV: none on rejection.
- Source symbols: `src/farmbench/engine/routine-husbandry.ts#routineOperatorSkill`, `#routineProcedureQualified`, `src/farmbench/engine/workforce.ts#WORKER_SPECIALTIES`, `#setWorkerSpecialty`, `#attemptCertification`.
- Evidence class: source-verified.

## Notes

`routineProcedureQualified` exempts owner/empty, accepts a `livestock_safety` certification, or a `stockperson` specialty (`routine-husbandry.ts:165-180`). Both enabling paths exist in `manage_workforce` (`src/farmbench/tools/registry/workforce.ts:213-281`), so the gate is satisfiable without hidden state. Note the specialty path uses `find` (first seam) while `stockOperatorQualified` uses `some`; a worker with several seams could see different answers between the two helpers. This is a consistency nit, not a live failure for one-seam workers.
