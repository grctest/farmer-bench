# Stage 2 — Skill gating (fully functional)

Skill is derived from persisted labour state, invasive procedures require a stockperson specialty or livestock-safety certification, caller `skill` is ignored and both rejection codes name installed enabling tools.

## Gate matrix

| Gate | Status | Evidence class | Exact source |
|---|---|---|---|
| Exposed | Pass | source-verified | `manage_workforce` `src/farmbench/tools/registry/workforce.ts:37`; `train_worker` `src/farmbench/tools/registry/labor-training.ts:26`; `hire_worker` `src/farmbench/tools/registry/labor.ts:311` |
| Reachable | Pass | source-verified | `routineProcedureQualified` `src/farmbench/engine/routine-husbandry.ts:151` reads `labour.workers` and `workerSeams` |
| Executed | Pass | source-verified | `routineProcedureHusbandry` `src/farmbench/tools/livestock/registry-livestock-husbandry.ts:1446` calls `routineOperatorSkill(state, operatorId)` |
| Effective | Pass | source-verified | `applyRoutineProcedure` `routine-husbandry.ts:200` gates `SKILL_TOO_LOW` and `OPERATOR_NOT_QUALIFIED` |
| Observable/recoverable | Pass | source-verified | handler adds `enablingTool:'train_worker'` for `SKILL_TOO_LOW` and `manage_workforce` for `OPERATOR_NOT_QUALIFIED` (handler :~1500) |
| Settled/durable | Pass | source-verified | no skill persisted from caller; `skill` echoed in `ignoredArgs` |
| Repeatable | Pass | source-verified | deterministic state read, no hidden seed dependence |

## Trace

`operatorId = stringArgAny(input,'operatorId','operator_id')`; `skill = routineOperatorSkill(state, operatorId)`. `routineOperatorSkill` returns `OWNER_ROUTINE_SKILL = 1` for empty/owner ids and `worker.skill ?? 0` otherwise (`routine-husbandry.ts:112-120`). `routineProcedureQualified` (private) allows empty/owner, else requires worker present plus either `certifications.includes('livestock_safety')` or a `workerSeam.specialty === 'stockperson'`; only `dehorn`/`castrate` invoke it.

`stockOperatorQualified` (`routine-husbandry.ts:~127`) is the broader shared gate used by herd-work/species-chore tools and also requires `workerAvailable`.

The failed prior finding "SKILL_TOO_LOW has no enabling tool" is **historical**: current source names `train_worker`, and that tool is registered. The prior "skill still advertised" finding is also **historical**: `fallbackArgKeysFor` filters `skill` for `manage_livestock` (`src/farmbench/tools/input-schema-fallbacks.ts:881`).

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| Operator skill is state-derived | source-verified | `routine-husbandry.ts#routineOperatorSkill` :112 |
| Certification/specialty gate exists | source-verified | `routine-husbandry.ts#routineProcedureQualified` :151; `ROUTINE_SAFETY_CERTIFICATION` :109 |
| Caller `skill` ignored and reported | source-verified | `registry-livestock-husbandry.ts#routineProcedureHusbandry` :~1490 |
| Enabling tools exist | source-verified | `workforce.ts:37`, `labor-training.ts:26`, `labor.ts:311` |

No finding. No runtime probe.
