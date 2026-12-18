# Stage 7 - Daily management chores: best and worst

**Verdict: partial.** The daily chores exist, are charged and are recorded, and skipping them has real consequences. Pen cleaning, the one chore a feedlot would use against mud, does not touch pen condition.

## Evidence matrix

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | `manage_livestock` feed/water/clean actions (`src/farmbench/tools/livestock/livestock.ts:92-100`); `husbandry_task` care tasks from `CARE_TASKS` (`src/farmbench/engine/care.ts:18-35`); `manage_herd_work` sessions (`src/farmbench/engine/herd-work.ts`). | source-verified | pass |
| Reachable | `ROUTINE_PROCEDURES` allows feedlot for dehorn, castrate, tag_id, hoof_trim, dental and pen_cleaning (`src/farmbench/engine/routine-husbandry.ts:46-109`); `pen_cleaning` is also a `CARE_TASKS` entry with a 1,200c cost and 1 owner hour (`care.ts:77-83`). | source-verified | pass |
| Executed | `applyRoutineProcedure` charges the veterinary account, rolls a seeded complication on the `husbandry.routine` stream, appends a bounded procedure record, adjusts health and records the care task for pen cleaning (`routine-husbandry.ts:220-367`). Chores are capped per phase: the first `HERD_CHORE_PHASE_CAP` are included and extras are priced at `herdChoreOvertimeCostCents` (`src/farmbench/engine/herd-work.ts`, per `lat.md/machinery-labor.md:217`). `careTaskClaimedThisTick` refuses a second pen-cleaning claim in the same tick (`routine-husbandry.ts:234-239`; `care.ts`). | source-verified | pass |
| Effective | Feeding sets the herd reserve that `herdSufficiency` consumes; an empty reserve drops feed sufficiency toward 0, which raises `dailyMortality` and cuts output (`src/farmbench/engine/livestock-tick-helpers.ts:335-368, 387-494`). Water has the same shape with `waterAvailabilityForHerd`. Care neglect raises `careStatus.healthPenaltyPerDay` (`src/farmbench/engine/care.ts#careStatus`). **Pen cleaning does not change `predation.beddingConditionPct`** - only `manage_predation action:hygiene` restores bedding to 95 (`src/farmbench/engine/predation.ts:782-811`); the Night pass decays it 1.5/night (`predation.ts:893-908`). | source-verified | **partial** |
| Observable and recoverable | `get_herd_status` publishes care-due ages, neglect flag and reasons (`src/farmbench/engine/care.ts#careStatus`); reserve alerts and `reserveQualityReport` warn on low feed/water; a blocked chore returns a specific code and leaves state unchanged. | source-verified | pass |
| Settled and durable | Care records are bounded (`MAX_CARE_TASK_RECORDS = 20`, `care.ts:165`); procedure records are bounded per herd (`routine-husbandry.ts:252-265`); costs post through the ledger. | source-verified | pass |
| Repeatable and economical | Chore capacity binds: one pen-cleaning per tick and the per-phase chore allowance. A hired stockperson needs the `stockperson` specialty for invasive procedures (`routine-husbandry.ts:127-159`). | source-verified | pass |

## Trace

- **Public tool/action:** `manage_livestock` (feed/water/clean/pen_cleaning), `husbandry_task`, `manage_herd_work` (`schedule`, `run_weigh_session`, `run_drench`).
- **Registration/availability:** livestock group order 81; `husbandry_task` and herder work in the animal/livestock groups.
- **Handler:** `registry-livestock.ts#manageLivestock`, `src/farmbench/engine/routine-husbandry.ts#applyRoutineProcedure`, `src/farmbench/engine/herd-work.ts#scheduleHerdWorkDay`.
- **Engine mutation:** feed/water reserves, `herd.procedures`, `herd.care.recentTasks`, health.
- **Scheduler/Night caller:** `advanceHerdForTick` and `advanceHerdDetail` run every phase; herd-work sessions run on their due day with crew hours.
- **Persisted state/invariants:** `herd.care`, `herd.procedures`, reserves; `assertLivestock`.
- **Observation/alert:** care-due and neglect reasons; `herdRationProjection`.
- **Ledger/NAV settlement:** veterinary/wage expenses; reserve value is inventory NAV.

## Best versus worst practice

- **Best:** feed and water every day, keep the pen clean, inspect, and call the vet when prevalence rises.
- **Worst:** skip feed - reserves empty, sufficiency falls, mortality rises; leave a frozen trough - frozen fraction alert and lower water sufficiency; skip pen work - the care ledger flags neglect.
- **Caveat (FB-F7):** for the mud/wet/frozen gain penalty specifically, the chore that would fix it is `manage_predation action:hygiene`, not `pen_cleaning`, and only for a herd registered with the predation seam (FB-F6).

## Findings

- FB-F7 (pen cleaning does not restore pen condition).
- FB-F6 (pen condition opt-in).
