# Stage 1 - Identity, hiring and discovery

Question: does a flower-cutting specialty exist, do the hiring tools create a real `WorkerState`, and can a caller forge skill or wage?

## Verdict

Fully functional. The specialty exists in current source (correcting the prompt's stale premise that it does not), hiring is seeded and bounded, and the worker record persists wage, hours, fatigue, certifications and PPE.

## Evidence matrix

| Check | Authority / exact symbol | Evidence class | Result |
| --- | --- | --- | --- |
| Flower-cutting specialty | `src/farmbench/engine/workforce.ts#WORKER_SPECIALTIES.flower_cutter` (line 44): label "Cut-flower harvesting", minSkill 0.6 | source-verified | Pass |
| Specialty id guard | `workforce.ts#isWorkerSpecialtyId` (51-53) | source-verified | Pass |
| Skill factor consumer | `workforce.ts#workerSkillFactor` (used by harvest settlement, see stage 9) | source-verified | Pass |
| Hiring authority | `src/farmbench/engine/labour-management.ts#hireMarketCandidate` (717+), `#hireWorker` (22-27) | source-verified | Pass |
| Hiring tool | `src/farmbench/tools/registry/labor.ts` `hire_worker` (316+), phase M/A/E, `available: externalLaborAllowed` | source-verified | Pass |
| Skill cannot be forged | `hire_worker` clamps a declared skill to the week's market ceiling (`labor.ts:400-436`); named candidate binds its own skill | source-verified | Pass |
| Wage from catalog bands | Per-role wage bands resolved by the hiring handler (documented `lat.md/machinery-labor.md`); caller values bounded | source-verified | Pass |
| Worker record fields | `src/farmbench/engine/labor.ts#WorkerState` (80+): skill, hourlyWageCents, shiftHours, fatigue, payAccruedCents, employed, certifications, time-off/illness seams | source-verified | Pass |
| Worker seam persistence | `state.workerSeams` (`WorkerSeamState`) carries specialty, hours-worked-today, chore hours, performance | source-verified | Pass |
| Specialty assignment tool | `workforce.ts#setWorkerSpecialty` via `manage_workforce` (`src/farmbench/tools/registry/workforce.ts`) | source-verified | Pass |
| Certification path | `workforce.ts#attemptCertification` (seeded exam, real certificate + skill gain) | source-verified | Pass |

## Trace

`WORKER_SPECIALTIES` is the closed specialty table; `flower_cutter` is a first-class entry with a 0.6 skill floor. `hire_worker` draws a seeded market candidate (pool size and skill from the `labor.market` stream), clamps a caller-declared skill to that market ceiling, validates role and wage bands, posts the hiring cost, and appends a `WorkerState` to `state.labour.workers`. Specialty is written separately through `manage_workforce` into `state.workerSeams`, and certifications are earned through the paid seeded exam. No caller can set a wage or skill outside the published bounds.

## Findings

None at this stage. (The prompt's "no flower-cutting specialty" premise is resolved in current source.)
