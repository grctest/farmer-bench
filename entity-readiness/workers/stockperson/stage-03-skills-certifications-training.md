# Stage 3 — Skills, certifications and training

**Verdict:** Partially functional. `train_worker`, `workerSkillFactor` and paid seeded exams are real and wired; the certification vocabulary contains no vet/vaccinate credential for herd-health duties, and wage-band enforcement does not use the hired role's band.

## Evidence matrix

| Gate | Status | Claim | Evidence | Class |
|---|---|---|---|---|
| Exposed | Pass | `train_worker`, `manage_workforce(action='certify')` registered once; closed schemas admit `workerId`, `certification` | `registry/labor.ts:1718`; `registry/workforce.ts:149-170`; `input-schema-fallbacks.json` entries | source-verified |
| Reachable | Pass | Training needs an employed worker and `$125`; exam needs cash `$60` and respects 7-day retry and 12-attempt caps | `registry/labor-training.ts:36-60`; `workforce.ts:544-552` | source-verified |
| Executed | Pass | `trainWorker` raises skill +0.1 capped 2.0; `attemptCertification` is seeded and posts fee | `labour-management.ts:469-496`; `workforce.ts:529-639` | source-verified |
| Effective | Partial | Skill feeds `workerSkillFactor` into chore grading and harvest settlement; no vet/vaccinate cert exists for health duties | `workforce.ts:650-661`; `task-assignments.ts:831-842`; `crop-completion.ts:1147`; SP-08 | source-verified |
| Observable + recoverable | Pass | Skill/certs appear in crew readiness; exam failures return `CERT_EXAM_FAILED` with pass probability and next attempt day | `observe-views.ts:1923,1928`; `workforce.ts:595-607` | source-verified |
| Settled + durable | Pass | Exam fee posts to `professional_fees`/cash; training day stamp and skill persist | `workforce.ts:553-577,610-635` | source-verified |
| Repeatable + economical | Partial | Five trainings can take a 0.3 worker to 0.8 (source arithmetic); no runtime proof and no stockperson-specific return | `labour-management.ts:477-480`; SP-09 | source-verified |

## Full trace

**Public tool / action + exact schema.** `train_worker` (`registry/labor-training.ts:26`, domain `labor`, phase `M/A/E`, args `workerId|worker_id`, `certification|cert`); `manage_workforce` `action='certify'` (`registry/workforce.ts:149`, args `workerId`, `certification|cert`). Provider schemas are generated closed fallbacks with the listed keys.

**Registration / availability predicate.** `laborTrainingToolEntries` is spread into `laborToolEntries` at `registry/labor.ts:1718` (registered once via `registry.ts:170`); `workforceToolEntries` at `registry.ts:173`. No `available` predicate on either. Duplicate names throw (`registry.ts:432-441`).

**Handler.** `train_worker` (`registry/labor-training.ts:32-157`): rejects unknown/non-employed, `SKILL_CAPPED`, `INSUFFICIENT_FUNDS`, and caller-named credentials not in `CERT_EXAM_IDS` (`:61-73`); a named cert routes to `attemptCertification` (`:78-110`), otherwise `trainWorker` plus a `professional_fees` ledger posting (`:112-156`). `manage_workforce` certify routes directly to `attemptCertification` (`registry/workforce.ts:152-158`).

**Engine mutation.** `trainWorker` (`labour-management.ts:469`): `skill = min(2, round((skill+0.1)*100)/100)`, training day stamp, no cert granted (`:481-495`). `attemptCertification` (`workforce.ts:529`): fee `CERT_EXAM_COST_CENTS=6000`, seeded `bernoulli(..., 'labour.cert', ...)` with pass probability `0.7 * min(1, skill/0.6)` (`:584-594`), on pass adds `TRAINING_SKILL_GAIN=0.1` and the named cert (`:610-624`). `workerSkillFactor` (`workforce.ts:650`): `0.9 + performance*0.1 + min(0.1, max(0, skill-0.5)*0.1)`.

**Scheduler/Night caller.** No Night caller for training. `workerSkillFactor` is consumed synchronously by `assign_task` (`registry/labor.ts:851`) and by harvest settlement (`crop-completion.ts:1147`); performance folding runs at Night via `advanceWorkerPerformanceNight` (`labor-system.ts:593`).

**Persisted state + invariants.** Skill/cert/training on `WorkerState` (`labor.ts:22,28,35`); `certAttempts` on the seam; enum check for `seam.specialty` (`invariants-extra.ts:1130-1132`).

**Observation / alert.** `CrewReadinessObservation.skill` and `.certifications` (`observe.ts:736,738`). Exam failure returns `nextAttemptDay = day + CERT_RETRY_COOLDOWN_DAYS` (`workforce.ts:604`).

**Ledger / NAV settlement.** Training `$125` and exam `$60` post as `professional_fees` debit / cash credit (`registry/labor-training.ts:117-133`; `workforce.ts:553-577`). Wages are paid from `WorkerState.hourlyWageCents` set at hire; `hire_worker` validates against the *widest* catalog band (1500–3200), not `livestock` 1600–2800 (`registry/labor.ts:175-189`; `catalog/data/labour/labour.json`) — SP-09.

**Exact source symbols.** `labour-management.ts#trainWorker:469`, `#TRAINING_COST_CENTS:113`, `#TRAINING_SKILL_GAIN:116`, `#MAX_WORKER_SKILL:119`; `workforce.ts#attemptCertification:529`, `#CERT_EXAM_IDS:642`, `#CERT_EXAM_COST_CENTS:47`, `#workerSkillFactor:650`; `registry/labor-training.ts#laborTrainingToolEntries:22`; `registry/labor.ts:1718`.

**Evidence class.** **source-verified**; arithmetic above is source-derived and proves reachability of a skill of 0.8 after five trainings from 0.3, not a runtime outcome.

## Findings

`SP-08` (Medium): no vet/vaccinate cert in `CERT_EXAM_IDS`; `SP-09` (Low): wage band check uses global min/max. See [findings-and-fixes.md](findings-and-fixes.md).
