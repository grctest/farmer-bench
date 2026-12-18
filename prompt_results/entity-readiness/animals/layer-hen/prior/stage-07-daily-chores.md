# Stage 7 - Daily management chores: best and worst

Probe basis: seed 1, ruleset `realism_v1`, default opening, 365-day horizon.
Runtime behavior **not re-probed**.

## What is claimed

Best is daily feed/water checks, egg collection, bedding refresh inside 7 days
and prompt vet response; worst is skipped chores, stale bedding or an unfilled
waterer. `ROUTINE_PROCEDURES` and `CARE_TASK_SPECS` must include layer-relevant
tasks and a scheduler/Night caller must actually run them through
`advanceHerdDetail`, binding qualified worker/contractor capacity. A skipped or
blocked chore must leave a recoverable, observable state; a care task must not
be claimed twice in a tick.

## Trace

| Element | Evidence |
| --- | --- |
| Tool / schema | `manage_livestock` actions `feed`, `water`, `pen_cleaning`, `treat`, `call_vet`, `inspect`, `bedding`-equivalent via `pen_cleaning`; `perform_species_chore` (`collect_eggs`, `manage_litter`, `check_brooder`, `mortality_pickup`); `register_species_detail`; `manage_herd_work`; `assign_task`/`hire_contractor` for capacity. |
| Registration / availability | `manage_livestock` requires a herd; `perform_species_chore` has no predicate; `assign_task`/`hire_contractor` are separate labor/machinery tools (contractor gated by the external-labor policy in `availableToolsForState`). |
| Handler | `src/farmbench/engine/care.ts#recordCareTask` (515); `src/farmbench/engine/routine-husbandry.ts#applyRoutineProcedure`; `src/farmbench/engine/species-husbandry.ts#performSpeciesChore` (275); `src/farmbench/tools/livestock/registry-livestock.ts#chargeDirectChore` (343). |
| Engine mutation | Care tasks stamp `herd.care` (lastFed/lastWater/lastBedding/lastVet/lastInspection/recentTasks) and apply bounded health deltas. Routine procedures post cost, roll complications, append `procedures`. Species chores update `speciesDetail`, litter, egg lots and product units. Direct chores increment the per-phase allowance and price overtime. |
| Scheduler / Night caller | `src/farmbench/engine/labor-system.ts#runNightDomainPasses` calls `advanceSpeciesChoresNight` (548) every Night; `src/farmbench/engine/livestock.ts#createLivestockSystem` runs `advanceHerdDetail` at Night for `individual` detail. `manage_herd_work` / `assign_task` bind crew hours; `recordDirectHerdChore` applies `HERD_CHORE_PHASE_CAP`. |
| Persisted state / invariants | `herd.care`, `herd.speciesDetail`, `herd.procedures`, `extendedSystems.herdWork` (phase chore counters), `workerSeams`; `assertHerdDepth`, `assertConditions`, `assertCropAnimalCareState`. |
| Observation | `careStatus` (feed/water/bedding/vet/inspection due + reserve gaps), `speciesChoreAlerts`, `speciesChoreProjection`, `herdDecisionProjection`, `get_herd_status`, `get_species_status`, `NO_CREW`/`NO_CREW` enabling `hire_worker`. |
| Ledger / NAV | Care feed/water draws are posted (`feed`/`inventory`), routine procedures post cost, species chores post `labor`/`cash`, overtime posts idempotently. |
| Exact source symbols | `src/farmbench/engine/care.ts#CARE_TASK_SPECS`, `#careStatus`, `#recordCareTask`, `#careTaskClaimedThisTick`, `#careTaskClaimedThisDay`, `#beddingStalenessPenaltyPerDay`, `#creditCareReserves`; `src/farmbench/engine/routine-husbandry.ts#ROUTINE_PROCEDURES` (layer: `tag_id`, `pen_cleaning` via `HOUSED_SPECIES`), `#applyRoutineProcedure`, `#stockOperatorQualified`; `src/farmbench/engine/species-husbandry.ts#SPECIES_CHORES`, `#performSpeciesChore`, `#advanceSpeciesChoresNight`, `#floorEggNightPatch`, `#registerSpeciesDetail`; `src/farmbench/engine/herd-work.ts#HERD_CHORE_PHASE_CAP`, `#recordDirectHerdChore`, `#herdChoreOvertimeCostCents`. |
| Evidence class | source-verified. |

## Verified mechanics

- Layer-relevant tasks exist: feed, water, bedding/clean/pen_cleaning, vet,
  inspect, tag_id, plus poultry chores (brooder, litter, egg collection,
  mortality pickup). `SPECIES_CHORES.collect_eggs` has a once-per-phase guard
  and a same-day guard; `recordCareTask` is guarded per tick and per day.
- Night passes are wired on both crewed and owner-only farms; litter decays
  2/night and docks health under 40%; brooder excursions dock health.
- `manage_livestock` direct chores consume the published per-phase allowance and
  price overtime through `herdChoreOvertimeCostCents`; a second same-tick claim
  of a care task is refused.
- Skipped chores surface as alerts with an enabling tool (`perform_species_chore`,
  `manage_livestock`, `hire_worker`, `register_species_detail`).

## Defects / gaps

- `perform_species_chore` never binds crew hours or the direct-chore allowance:
  it charges a flat `costCents` and can be repeated across herds in one phase
  (per-herd guard only). The advertised "qualified worker capacity" binding is
  only the `stockOperatorQualified` check, not hours.
- `collect_eggs` creates an egg lot with value but posts no `inventory` debit /
  `livestock_sales` credit (only the 700 c chore cost), unlike the `collect`
  action (LH-14).
- The `collect_eggs` provider description says "counting only, no saleable lot"
  while the handler mints a saleable lot (LH-14).
- Bedding that was never recorded is not stale: `careStatus.lastBeddingDays`
  is null and no penalty fires (welfare scores 6/10). Only a recorded bedding
  older than 7 days penalizes. A flock that never beds is treated as unmanaged,
  not neglected (`herdWelfare` partial).

## Evidence matrix

| Gate | Verdict | Evidence |
| --- | --- | --- |
| Exposed | pass | live tools registered once. |
| Reachable | pass | herd-scoped. |
| Executed | pass (source) | handlers mutate care state; Night passes run. |
| Effective | partial | health/litter/egg effects are real; species-chore capacity binding and egg-lot ledger are not. |
| Observable / recoverable | pass | due-chore alerts name the enabling tool. |
| Settled / durable | partial | ledger balanced for chores; egg lot value has no counter-entry. |
| Repeatable / economical | partial | paid per chore; no crew-hour consumption on the species path. |

Stage verdict: **partially functional**.

## Findings touching this stage

- **LH-14 (Low/Medium)** - egg lot minted without a ledger entry; stale description.
- **LH-13 (Medium)** - housing cost constants dormant.

## Runtime status

Not re-probed.
