# Stage 2 — Skill gating (Fully functional)

Operator skill, stockperson specialty, safety certification and under-skilled rejection recovery are all state-derived and tool-enabled.

## Gate matrix

| Gate | Status | Evidence class | Exact source |
|---|---|---|---|
| Exposed | Pass | source-verified | enabling tools `manage_workforce`/`hire_worker`/`train_worker` registered |
| Reachable | Pass | source-verified | `routineProcedureQualified` `routine-husbandry.ts:152`; `ROUTINE_SAFETY_CERTIFICATION='livestock_safety'` :109 |
| Executed | Pass | source-verified | `routineOperatorSkill` derives skill from state; caller `skill` filtered (`input-schema-fallbacks.ts:897`) |
| Observable/recoverable | Pass | source-verified | `SKILL_TOO_LOW` returns `{enablingTool:'train_worker'}` (`registry-livestock-husbandry.ts:1507-1508`) |

## Trace

`applyRoutineProcedure` returns `SKILL_TOO_LOW` (`:218`) then `routineProcedureQualified` (`:222`) gates on worker certification/specialty. Hiring and training modify workforce state, so a rejected agent has a real activation path. No current-source gap found in this stage.

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| Skill state-derived | source-verified | `engine/routine-husbandry.ts#routineOperatorSkill` |
| Recovery tool named | source-verified | `registry-livestock-husbandry.ts:1508` |
| Caller skill ignored | source-verified | `input-schema-fallbacks.ts:897` |

No open findings. No runtime probe.
