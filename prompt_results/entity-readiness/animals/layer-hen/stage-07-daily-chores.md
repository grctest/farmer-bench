# Stage 07 — Daily management chores (best and worst)

**Verdict: Fully functional (source-verified).**

## Evidence matrix

| Gate | Public surface | Registration / availability | Handler → mutation | Night/scheduler | Persisted state | Observation / alert | Ledger / NAV | Source symbol | Class |
|---|---|---|---|---|---|---|---|---|---|
| Care task catalogue | `manage_livestock` / care tools | `CARE_TASK_SPECS` includes `feed` (0.5h), `water` (0.25h), `bedding` (0.5h), `clean` (1h), `vaccinate`, `deworm`, `inspect`, `dispose`… | `recordCareTask` applies health delta | tick | `herd.care.recentTasks`, `lastFed*/lastWater*/lastBedding*` | overdue care notices | hours cost in workforce | `engine/care.ts#CARE_TASK_SPECS`, `#recordCareTask` | source-verified |
| Layer chores | `perform_species_chore` | `SPECIES_CHORES`: `check_brooder` (7d), `manage_litter` (14d), `collect_eggs` (1d, 700c), `mortality_pickup` (7d) | `performSpeciesChore`; `collect_eggs` draws accrued egg units into a graded lot | `advanceSpeciesChoresNight` (litter decay, floor-egg aging, brooder expiry) | `herd.speciesDetail`, `floorEgg*` | chore alerts (`poultryNextActions`, `poultryAlerts`) | 700c cost; lot value | `engine/species-husbandry.ts#SPECIES_CHORES`, `#performSpeciesChore` | source-verified |
| Routine procedures | `manage_livestock` routine procedures | `ROUTINE_PROCEDURES` includes `tag_id` for layer (poultry); others are cattle/sheep/swine | `procedureAllowsSpecies` gate; charge + welfare delta + complication | — | `herd.procedures` | `allowedSpecies` gating | costCents | `engine/routine-husbandry.ts#ROUTINE_PROCEDURES`, `#procedureAllowsSpecies` | source-verified |
| Scheduler/Night callers | `assign_task` / scheduler | workforce care duty | `recordCareTask` via worker task path; `advanceSpeciesChoresNight` in `runNightDomainPasses` | Night + scheduler | care records | task status | wage/hours | `engine/workforce.ts`; `labor-system.ts` line ~580 | source-verified |
| Double-claim guard | all care task callers | `careTaskClaimedThisTick` | same task/phase returns state unchanged | tick | `recentTasks` | — | no double pay | `care.ts#careTaskClaimedThisTick`; `recordCareTask` | source-verified |
| Skipped chore observable | `get_herd_status` / observation | `careStatus(herd, clock)` | missed feed/water/bedding → `care` penalty + notices | tick | `lastFed*`, `lastWater*`, `lastBedding*` | care overdue notice, `herdWelfare` issues | — | `care.ts#careStatus`; `livestock-tick.ts#finalizeHerdTick` | source-verified |
| Collect eggs once per day | `perform_species_chore chore=collect_eggs` | guard `lastEggCollectYearIndex/Day` | second call same day → `PRECONDITION_FAILED`; draw-through from `productUnits` prevents minting | Night floor-egg aging | `productUnits`, `lastEggCollect*`, `eggLotId` | `eggsCollectedDozens` | lot value `dozens * EGG_CENTS_PER_DOZEN` | `species-husbandry.ts#performSpeciesChore` | source-verified |

## Trace

1. `CARE_TASK_SPECS` and `ROUTINE_PROCEDURES` expose labour specs and a
   layer-permitted routine procedure (`tag_id`).
2. `SPECIES_CHORES` includes the layer-relevant `collect_eggs`, `manage_litter`
   and `check_brooder`, all gated by species `poultry`.
3. The scheduler/workforce path calls `recordCareTask` when a worker executes a
   duty; the Night pass runs `advanceSpeciesChoresNight` (in the
   `runNightDomainPasses` chain, `labor-system.ts` ~580) for litter decay,
   brooder expiry and floor-egg aging.
4. `recordCareTask` short-circuits when `careTaskClaimedThisTick` is true, so a
   task cannot be claimed (or paid) twice in a tick.
5. Skipped chores are observable: `careStatus` yields health penalties and
   `careOverdueNotice`; stale bedding feeds `beddingStalenessPenaltyPerDay` and
   `herdWelfare`.
