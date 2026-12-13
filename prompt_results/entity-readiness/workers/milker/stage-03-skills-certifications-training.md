# Stage 3 - Skills, certifications and training

Stage verdict: **Fully functional** technically (Low-severity drift).

Skill is real and persisted, training can reach 0.5, health-related certificates exist, specialty
assignment is distinct from training, and there is no milker wage band.

## Trace

| Concern | Evidence (source-verified) |
|---|---|
| Skill | `WorkerState.skill` (labor.ts:76-90); `trainWorker` +0.1 capped at 2 (labour-management.ts:514-541); `MAX_WORKER_SKILL = 2`. |
| Exam | `livestock_safety`, `vet_assistant` in [[src/farmbench/engine/workforce.ts#CERT_EXAM_IDS]] (1148-1156); [[src/farmbench/engine/workforce.ts#attemptCertification]] costs 6,000 c and persists certificates (1000-1146). |
| Exam probability | [[src/farmbench/engine/workforce.ts#certExamPassProbability]] (981-997) - no `milker` branch; `livestock_safety`/`vet_assistant` use the stockperson floor 0.5 (MILK-06). |
| Specialty vs training | Specialty is `workerSeams[].specialty`; training is `WorkerState.training` - distinct seams.
| No milker band | `catalog/data/labour/labour.json` has exactly four bands (machinery, field, livestock, logistics) - no milker entry; pay is the hired worker's band (labour-management.ts:139-145). |
| Worker skill factor | [[src/farmbench/engine/workforce.ts#workerSkillFactor]] (1158-1178) prices the milk lot at collect (registry-livestock.ts:1746-1756). |

## Findings

- **MILK-06 (Low)** - the exam-pass formula has no milker-specific floor; it silently reuses the stockperson floor.
