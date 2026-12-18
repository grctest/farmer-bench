# Stage 3 — Skill, qualification and training

**Question:** Does `SPECIALTY_FOR_OPERATION` map all machine operations to `machine_operator`, does `operatorQualifiedForOperation` verify specialty and 0.6 skill before binding, does training/coaching raise skill measurably, does low skill change loss/breakdown risk, and is there no false spray certification gate?

## Evidence matrix

| Check | Evidence (file / symbol) | Class |
|---|---|---|
| Operation map | `scheduler/index.ts#SPECIALTY_FOR_OPERATION` (248–269): till, plant, fertilize, harvest, haul, transport_machine, roll, mulch, stone_pick, bale_straw, forage (mow/rake/bale), irrigate_run, construct → `machine_operator` | source-verified |
| No other specialty covers those operations | one map lookup; `effectiveSpecialty !== requiredSpecialty` refuses (`scheduler/index.ts:341–346`) | source-verified |
| Specialty floor at bind | `scheduler/index.ts:350–355`: `worker.skill < WORKER_SPECIALTIES[requiredSpecialty].minSkill` → false (0.6 for machine_operator) | source-verified |
| `FIELD_WORK_MIN_SKILL` | re-exported from `labour-ramp.ts#FIELD_WORK_MIN_SKILL` (0.5) at `scheduler/index.ts:245`; separate from the 0.6 specialty floor | source-verified |
| Training raises skill | `labour-management.ts#trainWorker` (508) adds `TRAINING_SKILL_GAIN` 0.1 capped at `MAX_WORKER_SKILL` 2; tool `labor-training.ts#train_worker` | source-verified |
| Coaching raises performance | `worker-performance.ts#coachWorker` (139) raises `performanceScore` by `FEEDBACK_SCORE_STEP`; `workerSkillFactor` consumes performance | source-verified |
| Skill/fatigue changes harvest outcome | `workforce.ts#workerSkillFactor` (1190) consumed at `crop-completion-harvest.ts:1379` (settled lot value) | source-verified |
| Skill does **not** change breakdown/wear | `machinery.ts#breakdownHazard` (301), `#machineBreakdownProbability` (317), `machinery-system.ts:423–437` — no operator skill/fatigue argument | source-verified (MO-01) |
| No spray false gate | `scheduler/index.ts:367–372` cert check only for `operation === 'spray'`; machine ops take the final `return true` after specialty/skill/spend checks | source-verified |

## Complete trace

- **Public tool/action + schema:** `manage_workforce(action=specialty)`, `train_worker`, `coach_worker`, `get_worker_performance`, work-order verbs.
- **Registration / availability:** `labor-trainingToolEntries` (order 95), `laborPerformanceToolEntries` (49.51–49.54), `workforceToolEntries` (98.1).
- **Handler:** `setWorkerSpecialty`, `trainWorker`, `coachWorker`, `operatorQualifiedForOperation`.
- **Engine mutation:** seam `specialty`, `WorkerState.skill`, seam `performanceScore`; work-order binding.
- **Scheduler/Night caller:** qualification at fresh bind and each tick; `advanceWorkerPerformanceNight` in `runNightDomainPasses`.
- **Persisted state/invariants:** worker skill bounded [0.3,2] by `invariants-foundation.ts#assertHiredWorkers`; specialties validated against `WORKER_SPECIALTIES`.
- **Observation/alert:** `CrewReadinessObservation.skill`, `performance`, `qualifiedOperations`; `get_worker_performance` publishes score/reliability/delegation quality.
- **Ledger/NAV:** `train_worker` charges $125; coaching bounded feedback; skill affects harvest value through `workerSkillFactor`.
- **Exact source symbols:** `SPECIALTY_FOR_OPERATION`, `operatorQualifiedForOperation`, `setWorkerSpecialty`, `trainWorker`, `coachWorker`, `workerSkillFactor`, `breakdownHazard`, `FIELD_WORK_MIN_SKILL`.

## Assessment

**Partial.** Mapping, floor checks, training, coaching, performance readouts and the absence of a spray false gate are all source-verified. A low-skill operator settles a *lower-value* harvest lot, but breakdown and wear are unaffected by skill/fatigue (MO-01), so the prompt's "different breakdown risk" requirement is unmet.
