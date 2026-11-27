# Stage 3 — Skills, certifications and training

This stage checks the skill floor for haul assignment, that training can lift a driver to the threshold, that a real CDL can be earned and persisted, that the 150-mile exemption radius is applied to distance, and that the caller cannot forge CDL status.

## Evidence matrix

| Claim | Evidence class | Source symbol (file:line) | Result |
|---|---|---|---|
| Skill ≥ 0.5 gate | source-verified | `tools/registry-work-order-activation.ts:253-263`; `engine/scheduler/index.ts:160-161,293-295` | Pass |
| `workerSkillFactor` prices skill into care settlement | source-verified | `engine/workforce.ts:649-661`; `engine/routine-husbandry.ts` consumer | Pass (not haul-specific) |
| `train_worker` raises skill by +0.1 | source-verified | `tools/registry/labor-training.ts:26-31,112-140`; `engine/labour-management.ts:468-496` | Pass |
| `attemptCertification` + `CERT_EXAM_IDS` grant real CDL persisted on `WorkerState` | source-verified | `engine/workforce.ts:529-639,641-647`; `tools/registry/labor-training.ts:61-110` | Pass |
| `FARM_CDL_EXEMPT_MILES = 150` applied to distance | source-verified | `engine/task-assignments.ts:174,263-271` | Pass |
| Caller cannot forge CDL status | source-verified | `tools/registry/labor.ts:202-222`; `tools/registry-work-order-activation.ts:274-291` | **Fail — LOG-002, LOG-006** |

## Full trace

**Public tool/action + exact schema.** `train_worker` (`tools/registry/labor-training.ts:22-160`, `action: 'train'`, phase `M/A/E`) with `workerId` and optional `certification`/`cert`. `manage_workforce` (`tools/registry/workforce.ts:34`, action `certify`) routes to `attemptCertification`. `hire_worker` (stage 1) exposes `certifications`, `cdlExemptMiles`. Generated schemas cover all these keys (source-verified in `input-schema-fallbacks.json`).

**Registration / availability.** Single registration per tool; `laborTrainingToolEntries` and `workforceToolEntries` spread into `TOOL_REGISTRY` (`tools/registry.ts:170-173`). `train_worker` has no availability predicate; it validates employed worker and funds.

**Handler.** `train_worker` with no certification charges `TRAINING_COST_CENTS = 12_500` and applies `trainWorker` (+0.1 skill, cap 2.0, no credential — `engine/labour-management.ts:469-496`). With a named certification it calls `attemptCertification` (`engine/workforce.ts:529-639`) which charges `CERT_EXAM_COST_CENTS = 6_000` on `professional_fees/cash`, increments `certAttempts`, rolls `bernoulli(passProbability, seed, 'labour.cert', ...)`, and on pass raises skill +0.1 and appends the certification to `worker.certifications` plus a training record. `CERT_EXAM_IDS` includes `'cdl'` (`engine/workforce.ts:641-647`).

**Engine mutation.** `workerSkillFactor` (`engine/workforce.ts:650-661`) returns `0.9 + performance*0.1 + min(0.1, (skill-0.5)*0.1)`, used by `planChore` (`engine/task-assignments.ts:831-842`, via `tools/registry/labor.ts:851`) and by routine husbandry settlement. It does **not** apply to haul work orders; the haul skill gate is the binary `worker.skill < 0.5` check. `cdlGateForHaul` (`engine/task-assignments.ts:274-304`) filters certifications to the safe set and calls `evaluateWorkSafety` with `cdlRequired = !haulWithinCdlExemption(distanceKm, exemptMiles)`.

**Scheduler / Night caller.** `operatorQualifiedForOperation` (`engine/scheduler/index.ts:239-307`) re-applies the skill/CDL gate at every dispatch and resume (513-547, 755-778, 1039-1045). Night certification auditing is unrelated to CDL (`applyCertificationInspection`, `engine/labour-management.ts:440-465`).

**Persisted state + invariants.** `WorkerState.skill`, `certifications`, `training` (`engine/labor.ts:19-56`); `WorkerSeamState.certAttempts` (`engine/state/foundation-seams.ts`); validated by `assertWorkerSeams` (`engine/state/invariants-foundation.ts:386-394`) and `assertStateInvariants` (`engine/tick.ts:103`).

**Observation / alert.** `CrewReadinessObservation.certifications` and `qualifiedOperations` (`engine/observe-views.ts:1917-1935`) disclose earned CDL and which operations the driver can run. Failed exam returns `CERT_EXAM_FAILED` with `nextAttemptDay` (`engine/workforce.ts:595-606`).

**Ledger / NAV settlement.** Exam fee and training fee post as `professional_fees` debits with cash credits (`engine/workforce.ts:553-569`; `tools/registry/labor-training.ts:117-133`). Certifications are not NAV assets.

## Gate assessment

Exposed Pass · Reachable Pass · Executed Pass · Effective **Partial (LOG-002, LOG-006)** · Observable Pass · Settled Pass · Repeatable Not re-probed.

**Stage verdict: Partially functional.** The earned-CDL path is real and persisted, but a caller can declare `cdl` at hire and can widen the exemption radius, so the credential cannot be trusted as caller-proof.
