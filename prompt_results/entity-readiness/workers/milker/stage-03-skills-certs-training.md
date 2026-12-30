# Stage 03 — Skills, certifications and training

Prompt section 3.3.

Evidence class: **source-verified**.

## Evidence matrix

| Check | Result | Symbol | Evidence |
|---|---|---|---|
| Skill applies to milking | `milkComponentPricing({…, skillFactor: workerSkillFactor(state, boundMilker)})`; skill bonus `min(0.1, max(0, skill-0.5)*0.1)` | `engine/workforce.ts#workerSkillFactor`; `registry-livestock.ts#collectLivestock` | source-verified |
| Training to 0.5 | `trainWorker` adds `TRAINING_SKILL_GAIN = 0.1`, capped at `MAX_WORKER_SKILL`; `train_worker` priced $125 | `engine/labour-management.ts#trainWorker`; `tools/registry/labor-training.ts` | source-verified |
| Training does not grant certs | `trainWorker` ignores `certification` | `engine/labour-management.ts#trainWorker` | source-verified |
| Certification exams | `CERT_EXAM_IDS = sprayer_applicator, wps_handler, cdl, equipment_training, livestock_safety, vet_assistant`; `attemptCertification` seeded pass/fail, fee, retry cooldown | `engine/workforce.ts#CERT_EXAM_IDS`, `#attemptCertification` | source-verified |
| Cert required by parlour | none — milking is gated by specialty + skill, not a certificate; `livestock_safety` reduces injury risk (`isSafetyCertified` in `rollInjury`) | `engine/labor-system.ts#rollInjury`; `engine/safety.ts#SAFETY_CERTIFICATIONS` | source-verified |
| Assignment is distinct from training | `setWorkerSpecialty` writes the seam only; no skill change; `trainWorker` writes skill only; no seam | both symbols | source-verified |
| No separate milker wage band | `ROLE_WAGE_BAND` maps to `machinery|field|livestock|logistics`; `catalog/data/labour/labour.json` has no milker band; pay from `worker.hourlyWageCents` | `engine/labour-management.ts#ROLE_WAGE_BAND`; `catalog/data/labour/labour.json`; `engine/labor.ts#settleWorkerPay` | source-verified |
| Wage band really enforced at hire | `bandKey = ROLE_WAGE_BAND[role] ?? role`; out-of-band → `WAGE_OUT_OF_BAND` | `tools/registry/labor.ts#laborToolEntries` | source-verified |

## Trace

`train_worker` → `laborToolEntries` handler → `trainWorker` → skill +0.1
→ `manage_workforce(action=specialty)` → `setWorkerSpecialty` (floor check)
→ `workerSkillFactor` → `milkComponentPricing` net multiplier on the lot.

## Findings

- No new finding.

## Stage verdict

**Functional** (source-verified).
