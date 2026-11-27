# Stage 2 — Best and worst assignment and working conditions

The skill floor is enforced at assignment, but a missing milker specialty never blocks parlour work and fatigue is only tracked generically through the hired worker's day loop.

## Evidence matrix

| Gate | Verdict | Evidence | Evidence class |
|---|---|---|---|
| Exposed | Pass | `manage_workforce action=specialty` exposes `workerId`, `specialty`; `SKILL_TOO_LOW` is a named rejection | source-verified |
| Reachable | Pass | Sub-0.5 assignment returns `SKILL_TOO_LOW` before any write (`workforce.ts:514-516`) | source-verified |
| Executed | Partial | `setWorkerSpecialty` writes seam; no parlour binding reads it | source-verified |
| Effective | Fail | `collect` parlor gate is machine/robot only (`registry-livestock.ts:725-743`); no worker skill or specialty check | source-verified |
| Observable and recoverable | Partial | Retry after `train_worker` raises skill; no rejection ever names an unassigned milker specialty | source-verified |
| Settled and durable | Pass | Worker fatigue/pay persisted in `LabourState`, night settlement in `labor-system.ts:858-886` | source-verified |
| Repeatable and economical | Partial | No cost difference between best and worst assignment | source-verified |

**Stage verdict: Partially functional.**

## Full trace

1. **Public tool/action + exact schema.** `train_worker` (`tools/registry/labor-training.ts:22-160`) and `manage_workforce action=specialty` (`workforce.ts:127-148`). Fallback keys for `train_worker` include `workerId`, `worker_id`, `certification`, `cert`, `skill`; `manage_workforce` keys as in stage 1.
2. **Registration/availability predicate.** `laborTrainingToolEntries` (order 95) and `workforceToolEntries` (order 98.1) both domain `labor`, phase M/A/E, no state predicate; single registration each, validated by `TOOL_BY_NAME` duplicate guard (`registry.ts:432-441`).
3. **Handler.** `train_worker` checks `worker.employed`, `MAX_WORKER_SKILL`, cash, then `trainWorker` (`labour-management.ts:469`) or `attemptCertification` (`workforce.ts:529-639`). `setWorkerSpecialty` checks `minSkill` 0.5 for milker.
4. **Engine mutation.** `trainWorker` raises `WorkerState.skill`; `setWorkerSpecialty` upserts seam; `collect` mutates herd product units and inventory regardless.
5. **Scheduler/Night caller.** `updateWorkerDay` (`labor.ts:82-102`) accrues fatigue `+ max(0,hours-8)*5`, called from `createLaborSystem` (`labor-system.ts:736-740`, night recovery `:713-726`). Fatigue gates `workerAvailable` (`labor.ts:191-198`) only in scheduler paths (`scheduler/index.ts:262,1172`); the `collect` path never calls it.
6. **Persisted state + invariants.** `WorkerState.fatigue`, `payAccruedCents`, `resignedDay`, `injury` (`labor.ts:19-56`) persist across ticks; `workerSeams.specialty` validated at `invariants-extra.ts:1130-1133`.
7. **Observation/alert.** `CrewReadinessObservation` shows skill/fatigue/morale but not specialty (`observe-views.ts:1917-1937`). A missed milking raises `missedMilkings` at Night (`livestock-tick.ts:673-688`) and is published by `get_herd_status` (`foundation.ts:485-486`).
8. **Ledger/NAV settlement.** Training posts `TRAINING_COST_CENTS` to `professional_fees`/cash (`labor-training.ts:117-147`); assignment posts nothing; parlour output settles through milk lots independent of the assigned worker.
9. **Exact source symbols.** `engine/workforce.ts:28-33,505-523`; `tools/registry/labor-training.ts:22-160`; `engine/labor.ts:82-102,191-198`; `engine/labor-system.ts:713-740,858-886`; `engine/livestock-tick.ts:673-688`; `tools/livestock/registry-livestock.ts:725-743`.
10. **Evidence class.** Source-verified; runtime not re-probed. Findings MK-01, MK-02, MK-03, MK-06.
