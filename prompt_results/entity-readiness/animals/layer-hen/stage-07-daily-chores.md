# Stage 7 - Daily management chores: best and worst

Verdict: **Functional** for the chore mechanics themselves (paid, species-gated, once per
phase, real state effects, Night decay and missed-chore notices). One structural gap: chores
are direct paid actions, not scheduler work orders, and the species-chore path does not
consume the herd-chore phase cap.

## Evidence matrix

| # | Claim | Evidence class | Source | Result |
|---|---|---|---|---|
| 7.1 | `CARE_TASK_SPECS` includes layer-relevant tasks (feed, water, bedding, clean, pen_cleaning, vet, dispose, inspect) | source-verified | `engine/care.ts:54-162` | Confirmed |
| 7.2 | `ROUTINE_PROCEDURES` includes pen cleaning | source-verified | `routine-husbandry.ts:46,100-111` | Confirmed |
| 7.3 | `SPECIES_CHORES` includes brooder check, litter, egg collection and mortality pickup | source-verified | `species-husbandry.ts:176-240` | Confirmed |
| 7.4 | A chore cannot be claimed twice in one tick | source-verified | `species-husbandry.ts:294-311`; `careTaskClaimedThisTick` (`care.ts:478-490`) |
| 7.5 | Chores are species-gated | source-verified | `species-husbandry.ts:288-292` (`WRONG_SPECIES`) | Confirmed |
| 7.6 | Skipped chores leave observable, recoverable state | source-verified | litter decay + low-litter health penalty (`species-husbandry.ts:960-987`), `SPECIES_CHORE_MISSED` (`1001-1011`), floor eggs (`861-934`), brooder expiry (`970-986`) | Confirmed |
| 7.7 | The Night pass actually runs the chore consequences | source-verified | `advanceSpeciesChoresNight` (`species-husbandry.ts:937-1081`) called from `labor-system.ts:548` | Confirmed |
| 7.8 | Egg collection books only the accrual the tick produced (never mints) | source-verified | `species-husbandry.ts:351-451` draws `herd.productUnits`, caps at 8% of laying head in dozens (`394-397`), writes an inventory lot | Confirmed |
| 7.9 | Egg collection is blocked by an active withdrawal | source-verified | `species-husbandry.ts:366-379` | Confirmed (but the manual collect path is not, LH-F3) |
| 7.10 | Chores bind qualified worker capacity | source-verified | `perform_species_chore` requires `stockOperatorQualified` (`tools/registry/species-husbandry.ts:55-67`) | Confirmed, qualification only |
| 7.11 | Chores run as scheduler work orders with crew hours / contractor fallback | source-verified | `performSpeciesChore` posts directly to `labor`/`cash` (`species-husbandry.ts:553-581`); no work order is created; `recordDirectHerdChore`/`HERD_CHORE_PHASE_CAP` is used only by the `manage_livestock` routine path (`registry-livestock.ts:355-365`, `herd-work.ts:128-190`) | Partial |
| 7.12 | Bedding refresh inside 7 days is rewarded / stale bedding punished | source-verified | `manage_litter` adds 20 points and records a bedding care task (`species-husbandry.ts:342-350`); stale penalty `care.ts:464-470` | Confirmed |

## Trace

- **Public tools/actions** - `perform_species_chore` (`choreId`, `herdId`, `operatorId`),
  `register_species_detail`, `get_species_status`, `husbandry_task` (`animal-care.ts:364`),
  `manage_livestock action:feed|water|pen_cleaning|inspect|vet`,
  `dispose_contaminated_eggs` (lotId).
- **Registration/availability** - `speciesHusbandryToolEntries` orders 94.6-94.9, domain
  `livestock`, phase `M/A/E` (status is `*`); no `available` predicates and no domain
  prerequisites, so they are visible even with no herd and reject per call.
- **Handlers** - `performSpeciesChore`, `registerSpeciesDetail`, `disposeContaminatedEggs`;
  the `husbandry_task` action table in `animal-care.ts`.
- **Engine mutation** - `speciesDetail` stamps, `litterConditionPct`, `productUnits`,
  `healthPct`, inventory egg lots, `floorEgg*` seams, egg grade decay.
- **Scheduler/Night caller** - `advanceSpeciesChoresNight` (`labor-system.ts:548`).
- **Persisted state and invariants** - `HerdState.speciesDetail`, `floorEgg*`,
  `productUnits`, `productUnitsByProductId`, care records; `assertLivestock` bounds the
  outputs.
- **Observation/alert** - `speciesChoreAlerts` (`species-husbandry.ts:666-774`),
  `speciesChoreProjection` (`780-801`), `FLOOR_EGG_DEGRADED`, `SPECIES_CHORE_MISSED`,
  `EGG_COLD_CHAIN`, `EGG_STALE`.
- **Ledger/NAV settlement** - each chore debits its account (e.g. `labor`, `bedding`,
  `veterinary`) and credits `cash`; egg lots are `inventory` debits against
  `livestock_sales` credits.
- **Exact source symbols** - `CARE_TASK_SPECS`, `ROUTINE_PROCEDURES`, `SPECIES_CHORES`,
  `performSpeciesChore`, `advanceSpeciesChoresNight`, `floorEggNightPatch`,
  `careTaskClaimedThisTick`.
- **Evidence class** - source-verified. No runtime probe.
