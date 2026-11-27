# Stage 1 — Identity, specialty definition, and assignment

The `milker` specialty exists as a closed-vocabulary entry and can be assigned to a skilled worker through `manage_workforce`, but nothing in the milking loop reads the assignment.

## Evidence matrix

| Gate | Verdict | Evidence | Evidence class |
|---|---|---|---|
| Exposed | Pass (assignment tool); fail (no parlor-specialty tool) | `manage_workforce` registered once at `src/farmbench/tools/registry/workforce.ts:30-176` (order 98.1, domain `labor`, phase M/A/E); schema keys in `input-schema-fallbacks.json` include `specialty`, `workerId`, `worker_id`, `skill`, `verb`, `cert` | source-verified |
| Reachable | Pass | `manage_workforce` has no `available`/`prerequisite` predicate; no phase lock in M/A/E | source-verified |
| Executed | Pass (assignment) / Fail (consumption) | `setWorkerSpecialty` at `workforce.ts:505-523` upserts seam; no consumer in `collect` | source-verified |
| Effective | Fail | `SPECIALTY_FOR_OPERATION` (`scheduler/index.ts:209-228`) has no milking op; `TASK_KIND_SPECS` (`task-assignments.ts:40-127`) and `SPECIALTY_TASK_REQUIREMENTS` (`:404-413`) have no milker entry; `CARE_TASKS` (`care.ts:19-31`) has no milking duty | source-verified |
| Observable and recoverable | Fail | `CrewReadinessObservation` (`observe-views.ts:1917-1937`) publishes role/skill/fatigue/certs/spend/qualifiedOperations but not `specialty` | source-verified |
| Settled and durable | Pass | Seam validated by `invariants-extra.ts:1130-1133`, carried by `FarmState.workerSeams` through ticks | source-verified |
| Repeatable and economical | Partial | Assignment repeats idempotently (upsert by workerId); no economic effect to repeat | source-verified |

**Stage verdict: Partially functional.**

## Full trace

1. **Public tool/action + exact schema.** `manage_workforce action=specialty` with `workerId`/`worker_id` and `specialty` (`tools/registry/workforce.ts:127-148`). Exact fallback keys: `action, task, chore, duty, herdId, herd_id, assignees, workerId, worker_id, intervalDays, dutyId, duty_id, limitCents, limit_cents, specialty, certification, cert` (`tools/input-schema-fallbacks.json`, tool `manage_workforce`); `verb` and `workerId` are also merged from `COMMON_TOOL_ARG_KEYS` (`input-schema-fallbacks.ts:422-571`). Dispatch schema enforced by `validateToolArgs` (`runner/tool-validation.ts:39`), aliases normalized by `normalizeToolArgKeys` (`tools/registry-types.ts:276`, `TOOL_ARG_ALIASES` `:206`).
2. **Registration/availability predicate.** Single entry `workforceToolEntries` (`tools/registry/workforce.ts:30`), assembled into `TOOL_REGISTRY` (`tools/registry.ts:380`) with duplicate-name assertion (`:432-441`), filtered by `providerVisibleTools` (`:520`) and `exportToolSchemas` (`:586`); `availableToolsForState` (`:498`) and `isToolAvailableInPhase` (`registry-types.ts:118`) pass it in M/A/E with no state predicate.
3. **Handler.** `workforce.ts:127-148` delegates to `setWorkerSpecialty`; `isWorkerSpecialtyId` (`engine/workforce.ts:39-41`) checks the closed vocabulary; `worker.skill < WORKER_SPECIALTIES[specialty].minSkill` returns `SKILL_TOO_LOW` (`:514-516`).
4. **Engine mutation.** `upsertWorkerSeam` (`task-assignments.ts:587-602`) writes `specialty` onto the worker seam; no `WorkerState.role` change.
5. **Scheduler/Night caller.** None consumes `seam.specialty` for milking. Nearest readers: `operatorQualifiedForOperation` (`scheduler/index.ts:239-307`) and `specialtySkillFactor` (`task-assignments.ts:419-428`) — both restricted to field operations / chore kinds; `advanceDelegationNight` (`delegation.ts:237-282`) advances standing care duties only.
6. **Persisted state + invariants.** `WorkerSeamState.specialty` (`state/foundation-seams.ts:338-339`); `assertStandingDutiesState` validates closed ids (`state/invariants-extra.ts:1130-1133`) via `assertStateInvariants` (`state/invariants.ts:89`). Value survives tick and year boundary as part of the worker seam.
7. **Observation/alert.** `buildObservation` (`observe.ts:1669`) → `CrewReadinessObservation` (`observe-views.ts:1917-1937`) omits `specialty`; `get_herd_status` (`tools/registry/foundation.ts:470-486`) publishes `milkingsPerDay`/`missedMilkings` but not specialty. No rejection names `manage_workforce` as the missing-parlor-specialty enabler.
8. **Ledger/NAV settlement.** No ledger or NAV effect from assignment (`setWorkerSpecialty` returns `costCents:0`); milk revenue is booked independently at collect/sale (`registry-livestock.ts:917-929`, `registry-livestock-sales.ts:745-794`).
9. **Exact source symbols.** `engine/workforce.ts:28-33` (`WORKER_SPECIALTIES`), `:39-41` (`isWorkerSpecialtyId`), `:505-523` (`setWorkerSpecialty`); `tools/registry/workforce.ts:30,127-148`; `engine/scheduler/index.ts:209-228,239-307`; `engine/task-assignments.ts:40-127,404-428`; `engine/care.ts:19-31`; `engine/state/foundation-seams.ts:338-339`; `engine/state/invariants-extra.ts:1130-1133`.
10. **Evidence class.** All claims source-verified. No runtime probe. Finding MK-01 (Critical), MK-11 (Low).
