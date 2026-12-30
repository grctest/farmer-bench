# Stage 03 — Skills, certifications and training

Prompt section 3.3: does `workerSkillFactor` scale livestock work, does `trainWorker` raise
skill, do `attemptCertification`/`CERT_EXAM_IDS` grant the certs a livestock hand needs, do
the 0.5 specialty floors gate assignment, and do training cost and skill gain persist?

## Evidence matrix

| Check | Source behaviour | Symbol | Evidence |
|---|---|---|---|
| Skill factor | `workerSkillFactor = (0.9 + performance*0.1 + min(0.1,(skill-0.5)*0.1)) * (1 - fatigueDebit)`; feeds chore planning/`planChore` and harvest settlement | `workforce.ts#workerSkillFactor` | source-verified |
| Training | `trainWorker` charges `TRAINING_COST_CENTS` (12,500c) via ledger, raises skill by `TRAINING_SKILL_GAIN` (0.1), persists `WorkerState.skill` and `training.daysCompleted` | `labour-management.ts#trainWorker` | source-verified |
| Specialty floor persistence | `setWorkerSpecialty` writes `workerSeams[].specialty`; refuses < `WORKER_SPECIALTIES[x].minSkill` with `SKILL_TOO_LOW` | `workforce.ts#setWorkerSpecialty` | source-verified |
| Cert exams | `CERT_EXAM_IDS` = sprayer_applicator, wps_handler, cdl, equipment_training, livestock_safety, vet_assistant; `attemptCertification` charges 6,000c, rolls a seeded exam, pass grants cert + 0.1 skill, fail stamps retry cooldown (7 days); refused before charge on cooldown | `workforce.ts#attemptCertification`, `#CERT_EXAM_IDS` | source-verified |
| Certs consumed | `vet_assistant` required by `herd-health-programme` for `vaccinate`/`preg_check`; `livestock_safety` or `stockperson` satisfies `routine-husbandry#stockOperatorQualified`; `livestock_safety`/`vet_assistant` also read by `profit-opportunities` | `herd-health-programme.ts#VET_ASSISTANT_CERTIFICATION`, `routine-husbandry.ts#ROUTINE_SAFETY_CERTIFICATION` | source-verified |
| Standing-duty path certs | `careTaskBlocker` checks skill, specialty, availability only — **no certification check** for vaccinate/deworm/vet | `workforce.ts#careTaskBlocker` | source-verified |
| Skill floor on duty assignment | `setStandingDuty` / `runDutyRound` / `advanceStandingDuties` all call `careTaskBlocker`, so skill < 0.5 fails for vaccinate/deworm/foot_trim/shear/vet | `workforce.ts#setStandingDuty`, `#runDutyRound`, `#advanceStandingDuties` | source-verified |

## Notes

- The `livestock_safety` and `vet_assistant` certifications are real, earnable products with
  consumers on the health-programme and routine-husbandry tool paths. On the standing-duty
  roster path they are **not** consulted: a stockperson with skill ≥ 0.5 but no
  `vet_assistant` certification can be rostered onto a `vaccinate` standing duty and the
  Night pass will execute it. This is LW-02 (High).
- `workerSkillFactor`'s skill bonus is bounded at 0.1 and requires skill > 0.5 to matter, so
  training beyond the floor has a small but real settlement effect; the fatigue debit is the
  larger term.

## Stage verdict

**Partially functional** (source-verified). Skill floors and training are real; the
certification requirement for health duties is not enforced on the duty path (LW-02).
