# Stage 3 — Skills, certifications and training

**Gates assessed:** Exposed, Reachable, Effective. **Result: Pass with caveat (F-M4).** Evidence class: **source-verified**.

## Evidence matrix

| Check | Evidence (file:symbol) | Class |
|---|---|---|
| Specialties apply to workers | `engine/workforce.ts#WORKER_SPECIALTIES` :39-45 with published skill floors; `#setWorkerSpecialty` :991-1010 checks the floor | source-verified |
| Skill scales assigned work | `engine/workforce.ts#workerSkillFactor` :1190-1209 (skill + performance − fatigue debit), consumed by harvest settlement; `planChore` :915-925 `INSUFFICIENT_SKILL` | source-verified |
| Hire sets starting skill | `tools/registry/labor.ts#hire_worker` :398-431 (market candidate or bounded declared skill 0.3-2); `trainWorker` :508-535 (+0.1, capped 2) | source-verified |
| Certs earned, never declared | `hire_worker` rejects any non-empty `certifications`/`certs` with `VALIDATION_ERROR` naming `manage_workforce` (`labor.ts:499-514`); `attemptCertification` :1032-1177 charges 6,000c seeded exam | source-verified |
| No spurious sprayer/WPS grant | `CERT_EXAM_IDS` :1180-1187; pass probability skill-gated :1013-1026; `trainWorker` explicitly voids `options.certification` (:520-523); the foreman role block precedes cert checks in `operatorQualifiedForOperation` (:303 before :330) | source-verified |
| Skill gates visible before assignment | `observe-views.ts#taskKindMinSkill` :4886-4891; specialty floors in crew status (`observe-views.ts:4589`) | source-verified |
| Review competence for `taskReviewScore` | `engine/worker-performance.ts#taskReviewScore` :86-106 uses `min(delegationQuality, performanceScore(hand seam))`; published via `get_worker_performance` (`labor-performance.ts:109-150`) | source-verified |
| Specialty gate gap | `planChore` :970-984 hard-gates only `stockperson`; `SPECIALTY_TASK_REQUIREMENTS` maps `ditch_mowing`/`harvest_support`/`spray_guard` too (:447-459) but they only affect grading via `specialtySkillFactor` :465-474 | source-verified (F-M4) |

## Complete trace

- **Public tool/action + schema:** `manage_workforce` actions `specialty`, `certify`, `status` (`tools/registry/workforce.ts`); `hire_worker` skill/certs; `train_worker`; `get_worker_performance`.
- **Registration/availability:** workforce entries and labor/performance entries each spread once (`tools/registry.ts:190-194`).
- **Handler:** `setWorkerSpecialty`, `attemptCertification`, `trainWorker`, `coachWorker`/`warnWorker` for review competence.
- **Engine mutation:** `WorkerState.skill`, `certifications`, `training`; `workerSeams.performanceScore`, `specialty`.
- **Scheduler/Night caller:** `operatorQualifiedForOperation` :323-371 gates skill/specialty/certs at bind; `advanceWorkerPerformanceNight` (:270-331) matures `performanceScore`.
- **Persisted state/invariants:** `workerSeams` validated by `state/invariants-foundation.ts#assertWorkerSeams` :451-459.
- **Observation/alert:** `taskKindMinSkill`, specialty floors, `get_worker_performance` score/tier.
- **Ledger/NAV:** training and exam costs posted; skill changes affect settlement through `workerSkillFactor`, not direct cash.
- **Exact source symbols:** `WORKER_SPECIALTIES`, `CERT_EXAM_IDS`, `attemptCertification`, `trainWorker`, `workerSkillFactor`, `taskReviewScore`, `TASK_KIND_SPECS`, `SPECIALTY_TASK_REQUIREMENTS`, `planChore`, `specialtySkillFactor`.
- **Evidence class:** source-verified.

## Assessment

Skill, hire-time bounds, earned certifications and review competence are real and visible. The defect is F-M4: the published `machine_operator`/`spray_hand` requirements for allowlisted chores are not enforced by `planChore`, so an unqualified hand can take an allowlisted critical chore with no grading debit. No cert bypasses the foreman blocklist.
