# Stage 3 — Skills, certifications and training

**Stage verdict: Partially functional.** `workerSkillFactor` and performance-aware task grading are live, `train_worker` posts a real $125 cost and persists +0.1 skill, and `FIELD_WORK_MIN_SKILL = 0.5` is enforced at work-order binding. The field-chore skill floors duplicate the literal 0.5 instead of consuming the shared constant, and certification/certain specialties matter only to spray/haul/machinery work. Finding `FW-10` (Low).

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | `train_worker` (order 95) and `manage_workforce` (workforce group) registered once (source-verified) |
| Reachable | PASS | Employed-worker and cash prerequisites; unknown/capped skill rejected specifically (source-verified) |
| Executed | PASS | `trainWorker` returns persisted skill gain; ledger post + cash update in handler (source-verified) |
| Effective | PARTIAL | Skill scales grading and care settlement; `FIELD_WORK_MIN_SKILL` gate is live but duplicated in chore specs (source-verified) |
| Observable + recoverable | PASS | Readiness reports skill and certifications; training result echoes new skill (source-verified) |
| Settled + durable | PASS | Training fee posts once; skill/training stamp survives ticks (source-verified) |
| Repeatable + economical | PASS | Repeat training until cap 2.0; cost constant; no mint (source-verified) |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| `FIELD_WORK_MIN_SKILL = 0.5` | `src/farmbench/engine/scheduler/index.ts:205-206` | source-verified |
| Gate consumes constant in operator qualification | `src/farmbench/engine/scheduler/index.ts:239-263` | source-verified |
| Chore specs hard-code the same 0.5 floors | `src/farmbench/engine/task-assignments.ts:40-127` | source-verified |
| `workerSkillFactor` reads worker skill and seam performance | `src/farmbench/engine/workforce.ts:649-661` | source-verified |
| `workerSkillFactor` is consumed in care settlement and chore skill factor | `src/farmbench/tools/registry/labor.ts:851`, `src/farmbench/engine/routine-husbandry.ts#routineOperatorSkill` | source-verified |
| `trainWorker` +0.1 skill, cap 2.0, records training stamp | `src/farmbench/engine/labour-management.ts:469-497` | source-verified |
| Training costs $125 and posts to professional_fees/cash | `src/farmbench/tools/registry/labor-training.ts:20-106` | source-verified |
| Certification exam is paid and seeded (+0.1 skill on pass) | `src/farmbench/engine/workforce.ts:529-647` | source-verified |
| `WORKER_SPECIALTIES` floors and `CERT_EXAM_IDS` | `src/farmbench/engine/workforce.ts:27-36`, `:641-647` | source-verified |
| Specialty/cert relevance limited to spray, haul, machine operations | `src/farmbench/engine/scheduler/index.ts:208-228`, `:286-304` | source-verified |
| Design says specialities/certs relevant only where a field task needs them | `lat.md/machinery-labor.md:55-59` | committed-artifact |

## Full trace

- **Public tool / action + exact schema.** `train_worker` (domain `labor`, action `train`, phase `M/A/E`) at `src/farmbench/tools/registry/labor-training.ts:19-29`; generated schema admits `workerId`/`worker_id` and `certification`/`cert` (per-tool keys in `input-schema-fallbacks.json`). `manage_workforce` (domain `labor` group) at `src/farmbench/tools/registry/workforce.ts:34`.
- **Registration / availability predicate.** `laborTrainingToolEntries` and `workforceToolEntries` spread once at `src/farmbench/tools/registry.ts:170-173`; uniqueness asserted at `:431-441`; `train_worker` has no state predicate beyond handler checks (source-verified).
- **Handler.** `train_worker.invoke` at `src/farmbench/tools/registry/labor-training.ts:28-106`: validates worker/employment/cap/cash; with `certification`, delegates to `attemptCertification` with the run seed; without it, calls `trainWorker` and posts the fee.
- **Engine mutation.** `trainWorker` at `src/farmbench/engine/labour-management.ts:469-497` sets `skill`, `training.daysCompleted`, `lastTrainingYearIndex/Day`; `attemptCertification` at `src/farmbench/engine/workforce.ts:529-639` posts `professional_fees`/`cash`, increments `certAttempts`, grants certification and skill on a seeded pass; `setWorkerSpecialty` at `:504-523`.
- **Scheduler / Night caller.** `operatorQualifiedForOperation` (`src/farmbench/engine/scheduler/index.ts:239-304`) reads skill and specialty at binding; `advanceWorkerPerformanceNight` (`src/farmbench/engine/worker-performance.ts:232-293`) consumes graded tasks at Night; `runNightDomainPasses` (`src/farmbench/engine/labor-system.ts:583-614`) invokes it.
- **Persisted state + invariants.** `WorkerState.skill/training/certifications` persist; `WorkerSeamState.performanceScore/specialty/certAttempts` validated by `assertWorkerSeams` (`src/farmbench/engine/state/invariants-foundation.ts:386`); no skill invariant at the hub (source-verified).
- **Observation / alert.** `readiness.crew` includes `skill`, `certifications`, `qualifiedOperations` (`src/farmbench/engine/observe-views.ts:1917-1935`); `get_worker_performance` reports tier/score (`src/farmbench/engine/worker-performance.ts:295-331`).
- **Ledger / NAV settlement.** Training fee debit `professional_fees`, credit `cash` once (`src/farmbench/tools/registry/labor-training.ts:81-93`); cert fee likewise (`src/farmbench/engine/workforce.ts:553-577`); NAV sees reduced cash only (committed-artifact: `lat.md/scoring.md:7-11`).
- **Exact source symbols.** `trainWorker`, `train_worker.invoke`, `workerSkillFactor`, `FIELD_WORK_MIN_SKILL`, `operatorQualifiedForOperation`, `TASK_KIND_SPECS`, `attemptCertification`, `WORKER_SPECIALTIES`, `CERT_EXAM_IDS`, `assertWorkerSeams`.
- **Evidence class.** Source claims are **source-verified**; design intent is **committed-artifact**. No runtime probe.

## Consequence

Skill is a real, paid, persisted variable, and the under-skilled field worker cannot bind a work order. The only defect here is drift risk: the chore path duplicates the 0.5 threshold rather than importing the published constant, so a future change to `FIELD_WORK_MIN_SKILL` would leave `assign_task` behind. See `FW-10`.
