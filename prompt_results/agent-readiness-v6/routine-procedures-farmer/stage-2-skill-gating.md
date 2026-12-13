# Stage 2 - Skill gating

Trace state-derived operator skill, stockperson specialty, livestock-safety certification, and under-skilled rejection recovery.

Verdict: **Functional** (source-verified).

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Skill from state | `src/farmbench/engine/routine-husbandry.ts#routineOperatorSkill` (`routine-husbandry.ts:125-135`): owner/empty operator = 1, otherwise the worker's persisted `skill`; the handler reads `operatorId|operator_id` and ignores a caller `skill` (`src/farmbench/tools/livestock/registry-livestock-husbandry.ts:1413-1416`). |
| Worker skill range | Invariant 0.3-2 (`src/farmbench/engine/state/invariants-foundation.ts:419-440`); training adds 0.1 via `train_worker` (`src/farmbench/engine/workforce.ts:1120`). |
| Specialty | `ROUTINE_HUSBANDRY_SPECIALTY = 'stockperson'`, set through `manage_workforce` (`src/farmbench/engine/workforce.ts#setWorkerSpecialty`). |
| Certification | `ROUTINE_SAFETY_CERTIFICATION = 'livestock_safety'` (`routine-husbandry.ts:122`) via `attemptCertification` (`src/farmbench/engine/workforce.ts`). |
| Invasive gate | `dehorn`/`castrate` require owner or a worker with the cert or specialty (`routine-husbandry.ts:172-180`). |
| Per-procedure gate | `operatorSkill < procedure.minSkill` -> `SKILL_TOO_LOW` (`routine-husbandry.ts:238-240`), returned with `enablingTool: 'train_worker'`; `OPERATOR_NOT_QUALIFIED` names `manage_workforce` (`registry-livestock-husbandry.ts:1420-1440`). Both tools are registered (`src/farmbench/tools/registry/labor-training.ts:26`; `src/farmbench/tools/registry/workforce.ts:37`). |
| Recovery | Hire (`hire_worker`), train (`train_worker`), certify/specialise (`manage_workforce`), or use the owner. |

## Trace

- `manage_livestock { action: 'dehorn', herdId, operatorId }` -> `routineOperatorSkill` -> min skill 0.6 -> cert/specialty gate -> procedure.
- Under-skilled: `SKILL_TOO_LOW` with a real enabling tool; no state changes.
