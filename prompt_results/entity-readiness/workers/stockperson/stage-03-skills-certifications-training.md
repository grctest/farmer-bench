# Stage 3 - Skills, certifications and training

Stage verdict: **Fully functional** technically.

Skill, training and earned certificates are real and persisted, specialty assignment is a separate seam, and there is no stockperson wage band.

## Trace

| Concern | Evidence (source-verified) |
|---|---|
| Skill | `WorkerState.skill` (labor.ts:76-90); `trainWorker` +0.1 capped at 2 (labour-management.ts:514-541). |
| Exams | `livestock_safety`, `vet_assistant` in [[src/farmbench/engine/workforce.ts#CERT_EXAM_IDS]] (1148-1156); [[src/farmbench/engine/workforce.ts#attemptCertification]] (1000-1146) posts 6,000 c and persists the certificate. |
| Pass probability | [[src/farmbench/engine/workforce.ts#certExamPassProbability]] (981-997) uses the 0.5 stockperson floor for the health certs. |
| Vet cert gate | [[src/farmbench/engine/herd-health-programme.ts#VET_ASSISTANT_CERTIFICATION]] required for vaccinate/preg_check when certifications are supplied (231-240). |
| Skill factor | [[src/farmbench/engine/workforce.ts#workerSkillFactor]] (1158-1178) feeds chore quality and settlement. |
| No band | four catalog bands only (labour.json:3-24). |

## Findings

None.
