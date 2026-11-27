# Stage 3 — Skills, certifications and training

**Stage verdict: Fully functional (with the Stage 2 specialty note carried forward).** Skill, specialty, paid exams and both spray certificates are real persisted state with live callers and live gates.

## Evidence matrix

| Claim | Exact source symbol | Evidence class | Gate |
|---|---|---|---|
| Hire sets skill 0.3–2.0, default 1 | `src/farmbench/tools/registry/labor.ts:159-169`; `labour-management.ts#MAX_WORKER_SKILL:119` | source-verified | Exposed/Reachable pass |
| `trainWorker` raises skill by 0.1 capped 2.0 and posts a $125 ledger line | `labour-management.ts#trainWorker:469-496`; `tools/registry/labor-training.ts#train_worker:26-157` | source-verified | Executed/Effective pass |
| `attemptCertification` charges a seeded exam, raises skill and grants real certs | `workforce.ts#attemptCertification:529-639`, `#CERT_EXAM_IDS:642-647` | source-verified | Executed/Effective pass |
| Certs persisted on `WorkerState.certifications` and consumed by spray gate | `labor.ts#WorkerState:19-56`; `scheduler/index.ts:286-292` | source-verified | Effective pass |
| `machine_operator` minSkill 0.6 enforced at specialty assignment; consumed by `SPECIALTY_FOR_OPERATION` | `workforce.ts#WORKER_SPECIALTIES:28-33`, `#setWorkerSpecialty:505-523`; `scheduler/index.ts:209-228,264-274` | source-verified | Conditional gate (EO-06) |
| `workerSkillFactor` scales skill-sensitive care settlement | `workforce.ts#workerSkillFactor:650-661`; `tools/registry/labor.ts:851` | source-verified | Effective pass |
| Missing cert blocks (not warns) spray at activation and dispatch | `registry-work-order-activation.ts:216-252`; `scheduler/index.ts:286-292` | source-verified | Effective pass |

## Full end-to-end trace

**Public tool / action + exact schema.** `train_worker` (`domain labor`, phase M/A/E, args `workerId`/`worker_id`, `certification`/`cert`) registered by spreading `laborTrainingToolEntries` into `laborToolEntries` (`tools/registry/labor.ts:1718`); `manage_workforce` (`action certify|specialty`, `workerId`, `certification`/`cert`, `specialty`) at `tools/registry/workforce.ts#workforceToolEntries:30-177`. Both have generated closed schemas from `fallbackArgKeysFor`.

**Registration / availability predicate.** Single registration each; `manage_workforce` uses `manage_workforce` fallback keys including `action`, `specialty`, `certification`, `cert`; available in M/A/E; no extra hidden state predicate beyond being a registered tool.

**Handler.** `train_worker.invoke` (`labor-training.ts:32-157`) either routes a named certification to `attemptCertification` or charges training and calls `trainWorker`. `manage_workforce.invoke` case `certify` (`workforce.ts:149-170`) and case `specialty` (`workforce.ts:127-148`) call the engine helpers with the session seed.

**Engine mutation.** `attemptCertification` posts `professional_fees`/`cash`, bumps `workerSeams.certAttempts`, and on a seeded `bernoulli` pass appends the cert, +0.1 skill and training stamp to `WorkerState` (`workforce.ts:553-637`). `setWorkerSpecialty` rejects `SKILL_TOO_LOW` below `WORKER_SPECIALTIES[id].minSkill`.

**Scheduler / Night caller.** `advanceWorkerPerformanceNight` and `rollWorkerReliabilityNight` run in `runNightDomainPasses` (`labor-system.ts:592-593`); `workerSkillFactor` feeds `planChore` (`tools/registry/labor.ts:851`), and certs are read by `operatorQualifiedForOperation` each scheduler tick.

**Persisted state + invariants.** `WorkerState.certifications`, `.skill`, `.training` persist across ticks; `workerSeams.certAttempts`/`specialty`/`performanceScore` bounded by `assertWorkerSeams` (`invariants-foundation.ts:386-442`).

**Observation / alert.** `readiness.crew[].certifications` and `.skill` (`observe-views.ts:1923-1928`) plus `.qualifiedOperations` disclose the earned capability; failed exams return `CERT_EXAM_FAILED` with cost, attempts and `nextAttemptDay` (`workforce.ts:595-606`).

**Ledger / NAV settlement.** Exam and training fees post balanced `professional_fees`/`cash` entries, so cash and NAV fall once per action (`workforce.ts:553-569`; `labor-training.ts:117-133`).

**Exact source symbols.** `workforce.ts#CERT_EXAM_IDS:642`, `#attemptCertification:529`, `#setWorkerSpecialty:505`, `#workerSkillFactor:650`; `labour-management.ts#trainWorker:469`; `labor-training.ts#train_worker:26`; `tools/registry/workforce.ts#manage_workforce:30`; `scheduler/index.ts#SPECIALTY_FOR_OPERATION:209`.

**Evidence class:** source-verified; no runtime probe. Carried gap EO-06 is recorded in Stage 2.

## Findings raised

None new (EO-06 tracked from Stage 2). See `findings-and-fixes.md`.
