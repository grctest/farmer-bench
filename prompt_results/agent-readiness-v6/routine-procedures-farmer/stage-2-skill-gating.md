# Stage 2 — Skill gating

Verdict: **fully functional**
Evidence: source-verified.

## Question
Is operator skill state-derived, is the stockperson specialty and livestock-safety certification enforced, and does under-skilled rejection name a recovery path?

## Trace

| Element | Value |
|---|---|
| Public tools | `manage_livestock` procedure actions, `manage_workforce` `specialty`/`certify`, `train_worker` |
| Handler | `src/farmbench/tools/livestock/registry-livestock-husbandry.ts#routineProcedureHusbandry` reads `operatorId` only (caller `skill` echoed as `ignoredArgs`), then `routineOperatorSkill(state, operatorId)` |
| Engine | `src/farmbench/engine/routine-husbandry.ts#routineOperatorSkill` (owner = 1, worker = persisted skill), `#routineProcedureQualified` (stockperson specialty + `livestock_safety` for dehorn/castrate), `#procedureAllowsSpecies` |
| Workforce | `src/farmbench/engine/workforce.ts#WORKER_SPECIALTIES`, `#setWorkerSpecialty`, `#attemptCertification` (seeded exam on `labour.cert`) |
| Rejection | `SKILL_TOO_LOW` → `enablingTool: train_worker`; `OPERATOR_NOT_QUALIFIED` → `enablingTool: manage_workforce` |
| Persisted state | worker skill, certifications; herd procedures |
| Ledger/NAV | training/exam fees post |
| Invariant | `assertLivestock`, standing-duty invariants |
| Evidence class | source-verified |

## Gates
Exposed pass; Reachable pass (hiring/training/certification can satisfy the gate); Executed pass; Effective pass; Observable pass (both refusals name a real enabling tool); Settled pass; Repeatable pass.
