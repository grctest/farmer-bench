# 03 — Skills, certifications and training

**Stage verdict: Partially functional (source-verified).**

## Trace

| Step | Symbol / behaviour |
|---|---|
| Starting skill | `hireWorker` (`labour-management.ts:23`) seeds `WorkerState.skill` (0.3..2, validated by `assertLabourWorkers`); `trainWorker` (`:523`) raises skill against a capped ladder and charges/records training. |
| Skill gate on chores | `planChore`/`scoreTaskInstruction` reject below `TASK_KIND_SPECS[kind].minSkill` with `INSUFFICIENT_SKILL`; `taskKindMinSkill` is published on the observation (`observe-views.ts:7456`). |
| Specialty gate | `feeding_assist`/`forage_cut_check` require `stockperson` (`SPECIALTY_TASK_REQUIREMENTS`); `manage_workforce` action `specialty` sets it. `stockChoresQualified` is published per worker. |
| Scaling | `workerSkillFactor` (`workforce.ts:1342`) scales chore grading (`assign_task`), milking and harvest settlement. |
| Exams | `attemptCertification` (`workforce.ts:1180`) charges `CERT_EXAM_COST_CENTS` (6 000) via `professional_fees`, rolls a seeded pass and appends `CERT_EXAM_IDS` (`:1332`) certs. It does **not** grant certs for free. |
| No blocklist bypass | Holding `sprayer_applicator`/`wps_handler` does not let a foreman bind spray: `operatorQualifiedForOperation` checks the role blocklist before certifications (`scheduler/index.ts:303`). |
| Review competence | `taskReviewScore` (`worker-performance.ts:86`) uses the hand's performance and the reviewer's delegation quality — not the foreman's `skill`. |

## Evidence matrix

| Claim | Evidence class |
|---|---|
| Skill/specialty gates are real and pre-published to the agent | source-verified |
| Certifications cannot bypass the foreman operation blocklist | source-verified |
| A foreman can nevertheless buy certs it can never use (wasted fee) | source-verified |
| Starting skill set on hire; training raises it | source-verified |
| Runtime exam pass/fail | not re-probed |

## Gaps

- **FOR-01 (Medium):** review competence (0.9 re-open floor) is unreachable at the default hand performance of 0.85.
- **FOR-07 (Medium):** the foreman's own skill/coached performance does not feed review authority.
