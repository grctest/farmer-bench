# Stage 2 — Skill gating

## Stage verdict: Partially functional

Operator skill, specialty and safety certification are derived from state and caller `skill` is ignored; under-skilled rejection lacks a recovery hint.

## Scope

Trace state-derived operator skill, stockperson specialty, livestock-safety certification, owner capability and under-skilled rejection recovery.

## Evidence chain

| Gate | Finding | Evidence |
|---|---|---|
| Registry entry + phase | `manage_workforce`, `train_worker` (labor-training.ts:21), `hire_worker`, `manage_livestock action=dehorn|castrate|…` | source-verified |
| Provider schema/fallback/aliases | `operatorId`/`operator_id`, `skill` admitted but marked `ignoredArgs` (registry-livestock-husbandry.ts:1316,1336) | source-verified |
| Dispatcher validation | hered prerequisite, owner-capability blocks | source-verified |
| Handler | `routineProcedureHusbandry` derives `skill = routineOperatorSkill(state, operatorId)` and ignores caller `skill` (registry-livestock-husbandry.ts:1314-1325) | source-verified |
| Engine | `routineOperatorSkill` returns owner skill for owner/no operator, worker skill otherwise (routine-husbandry.ts:103-113); `routineProcedureQualified` requires `livestock_safety` cert or `stockperson` specialty for dehorn/castrate (116-131) | source-verified |
| Workforce | `WORKER_SPECIALTIES`, `setWorkerSpecialty`, `attemptCertification`, `trainWorker` (workforce.ts:27,389,413; labor-training.ts:21) | source-verified |
| Persisted state/invariants | worker seam skill/certifications under `assertWorkState`/invariants-extra | source-verified |
| Observation | `OPERATOR_NOT_QUALIFIED` names `manage_workforce` (registry-livestock-husbandry.ts:1333-1335); `SKILL_TOO_LOW` names nothing | source-verified |
| Ledger/NAV/scoring | no charge on rejection | source-verified |

## Positive path

A hired worker with `stockperson` specialty and a `livestock_safety` certificate clears the invasive-procedure gate; `train_worker` raises skill before a dental check.

## Negative/guard path

A low-skill operator gets `SKILL_TOO_LOW` with no enabling tool; an uncertified operator on dehorn gets `OPERATOR_NOT_QUALIFIED` naming `manage_workforce`.

## Findings

- **RP-02 (Medium):** add `enablingTool:'train_worker'` (or `hire_worker`) to the `SKILL_TOO_LOW` branch in `src/farmbench/tools/livestock/registry-livestock-husbandry.ts#routineProcedureHusbandry`, mirroring the existing `OPERATOR_NOT_QUALIFIED` hint.
- **RP-04 (Low):** remove `skill` from `TOOL_ARG_KEYS_BY_NAME['manage_livestock']` in `src/farmbench/tools/input-schema-fallbacks.json` so the exported schema does not advertise an ignored argument.

Source label: source-verified throughout. No runtime probe was run.
