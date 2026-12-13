# Stage 3 - Skills, certifications and training

Stage verdict: **Fully functional** technically (Low-severity drift).

Skill is a persisted number on `WorkerState`, training and exams raise it, the 0.5 specialty
floors gate assignment, and the earned credentials gate health-sensitive work. Two drifts are
recorded: the exam pass probability reuses a specialty floor, and the certification set is not
livestock-specific.

## Trace

| Concern | Evidence (source-verified) |
|---|---|
| Skill field | `WorkerState.skill` - [[src/farmbench/engine/labor.ts#WorkerState]] (76-90); hire admits 0.3-2.0 (labor.ts:413-419); `MAX_WORKER_SKILL = 2`. |
| Training | [[src/farmbench/engine/labour-management.ts#trainWorker]] (514-541) adds `TRAINING_SKILL_GAIN = 0.1`, capped at 2, and stamps `training.daysCompleted`/year/day. |
| Exam | [[src/farmbench/engine/workforce.ts#attemptCertification]] (1000-1146): 6,000 c fee posted, seeded `labour.cert` draw, pass raises skill by 0.1 and appends the certificate, fail stamps a 7-day cooldown and keeps the fee. |
| Exam ids | [[src/farmbench/engine/workforce.ts#CERT_EXAM_IDS]] (1148-1156): `sprayer_applicator, wps_handler, cdl, equipment_training, livestock_safety, vet_assistant`. |
| Pass probability | [[src/farmbench/engine/workforce.ts#certExamPassProbability]] (981-997) uses the `stockperson` floor (0.5) for `livestock_safety` and `vet_assistant`, the spray floor for applicator/WPS and the machine-operator floor otherwise. |
| Health-task cert gate | [[src/farmbench/engine/herd-health-programme.ts#VET_ASSISTANT_CERTIFICATION]] requires `vet_assistant` for vaccinate/preg_check when certifications are supplied (231-240). |
| Skill affects work | [[src/farmbench/engine/workforce.ts#workerSkillFactor]] (1158-1178) = `(0.9 + performance*0.1 + skillBonus) * (1 - fatigueDebit)`; consumed by `planChore` (labor.ts:1264), milk pricing at collect (registry-livestock.ts:1754) and harvest settlement (crop-completion-harvest.ts:1263). |
| Persistence | Skill, certifications and training ride `WorkerState` inside `labour.workers`, validated by the foundation invariant (`invariants-foundation.ts`, worker fields). |

## Findings

- **LW-06 (Low)** covers the market side of skill (a role-agnostic pool).
- Drift noted (not separately numbered): `certExamPassProbability` has no `milker` branch, and a
  livestock hand's `livestock_safety` exam probability is governed by the stockperson floor, which
  happens to equal the milker floor (0.5). If either floor changes, the two specialties diverge
  silently.
