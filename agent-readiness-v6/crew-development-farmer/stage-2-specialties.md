# Stage 2 — Specialties (crew-development)

**Stage verdict:** Fully functional.

**Scope:** `manage_workforce action=specialty` with a closed `specialty` id and `workerId`/`worker_id`; skill floors, rejection recovery through `train_worker`, and the specialty's effect on qualified assignment, scheduler capacity and harvest quality.

## Evidence chain

| Link | Current symbol / entry | Evidence | Notes |
|---|---|---|---|
| Registry + phase | `src/farmbench/tools/registry/workforce.ts#workforceToolEntries` | source-verified | M/A/E. |
| Provider schema / aliases | `src/farmbench/tools/input-schema-fallbacks.ts` (`workerId`, `worker_id`, `specialty`) | source-verified | Aliases exposed. |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool` | source-verified | Routes to `setWorkerSpecialty`. |
| Handler | `src/farmbench/tools/registry/workforce.ts` (specialty case) | source-verified | Validates closed ids. |
| Engine mutation | `src/farmbench/engine/workforce.ts#WORKER_SPECIALTIES`, `#setWorkerSpecialty` (389), `#workerSkillFactor`, `src/farmbench/engine/task-assignments.ts#specialtySkillFactor` | source-verified | Skill floor and quality factor. |
| Scheduler / Night caller | `src/farmbench/engine/scheduler/index.ts#runScheduler`, `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState`, `src/farmbench/engine/labor-system.ts#runNightDomainPasses` | source-verified | Specialty feeds capacity/quality. |
| Persisted state / invariants | `src/farmbench/engine/state/invariants-extra.ts` | source-verified | Worker seams bounded. |
| Observation | `src/farmbench/tools/registry/labor-performance.ts` (`get_worker_performance`) | source-verified | Performance readout. |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` | source-verified | Harvest quality reaches settlement. |

## Positive path

`setWorkerSpecialty` enforces the skill floor from `WORKER_SPECIALTIES`, and `specialtySkillFactor` multiplies `gradeTaskWork` performance skill so a matching specialty raises qualified work quality and harvest output; a low-skill worker is rejected and can recover through `train_worker`.

## Negative / guard path

Unknown specialty ids are rejected (`VALIDATION_ERROR`); a skill floor below the requirement is rejected before mutation. No stage-specific defect source-verified.

## Findings

None.
