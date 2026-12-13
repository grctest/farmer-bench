# Stage 7 - Daily management chores: best and worst

**Entity:** `layer`. **Scenario:** 60 hens, seed `farmer-seed-11`, `realism_v1`, 365 days (chosen, not simulated). Source-verified.

**Stage verdict: Fully functional.** Layer-relevant chores exist (brooder, litter/bedding, egg collection), are paid, once per phase, run through persisted state, and a blocked chore leaves a recoverable, observable state.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | PASS | `register_species_detail`, `perform_species_chore`, `get_species_status`; `manage_livestock action=tag_id`; `manage_water`; `manage_livestock action=feed`. |
| Reachable | PASS | Species detail must be registered once; chores are then available for the matching detail kind. |
| Executed | PASS | `performSpeciesChore` charges the labour account and stamps care tasks; `advanceSpeciesChoresNight` decays litter and docks health.
| Effective | PASS | `collect_eggs` books only accrued units (never mints), `manage_litter` refreshes bedding, brooder check adjusts temperature state, `tag_id` is a bounded routine procedure. |
| Observable | PASS | `speciesChoreAlerts` drives due-work alerts; `get_species_status` publishes litter/brooder/egg state; `get_herd_status` publishes care ages and neglect reasons. |
| Settled / durable | PASS | Care ledger and species detail persist; costs post to labour/cash.
| Repeatable | PASS | One claim per chore per phase; the next phase allows the next claim.

## Trace

| Step | Tool/action and schema | Registration / availability | Handler | Engine mutation | Night caller | Persisted state / invariants | Observation | Ledger / NAV | Exact symbol | Class |
|---|---|---|---|---|---|---|---|---|---|---|
| Register detail | `register_species_detail {herdId}` | poultry species | `registerSpeciesDetail` | creates `speciesDetail` seam; second registration rejected | n/a | `speciesDetail` | status | none | `species-husbandry.ts#registerSpeciesDetail` | source-verified |
| Egg collection | `perform_species_chore {choreId: collect_eggs}` | registered poultry | `performSpeciesChore` | books accrued `productUnits` into an origin-stamped egg lot; blocked by active withdrawal | n/a | care ledger `recentTasks` | alert due/complete | 700c labour | `species-husbandry.ts#SPECIES_CHORES`; `poultry.ts#collectableEggUnits` | source-verified |
| Litter / bedding | `perform_species_chore {choreId: manage_litter}` | registered poultry | `performSpeciesChore` | litter condition up, `recordCareTask('bedding')` | `advanceSpeciesChoresNight` -2/night, health below 40% | litter, care ledger | alert | 1,400c | `species-husbandry.ts#SPECIES_CHORES` | source-verified |
| Brooder | `perform_species_chore {choreId: check_brooder}` | registered poultry | `performSpeciesChore` | check stamp; brooder outside 24-35 C costs health at Night | `advanceSpeciesChoresNight` | brooder state | alert | 900c | `species-husbandry.ts#SPECIES_CHORES` | source-verified |
| Tag | `manage_livestock action=tag_id` | layer allowed | `applyRoutineProcedure` | skill gate, cost, seeded complication | n/a | herd procedures record | result | 600c | `routine-husbandry.ts#ROUTINE_PROCEDURES` | source-verified |
| Water | `manage_water` | livestock owned | water handler | fills reserve up to need, thaws, tests, repairs | n/a | `waterReserveL`, `waterQuality` | sizing code | published costs | `registry-livestock.ts` water handler | source-verified |

## Findings in this stage

None.

## Positive evidence

- `collect_eggs` does not mint eggs: it books the accrual the nightly layer tick already produced and refuses short requests; it is blocked by an active withdrawal, so a medicated flock cannot bank eggs through a chore.
- A chore cannot be claimed twice in a phase (`careTaskClaimedThisTick`), and duplicate claims neither pay twice nor stack health.
- A skipped chore is not silently beneficial: litter decays, brooder deviation costs health, and the care ledger records neglect with reasons.

## Negative evidence / gaps

- There is no dedicated "refresh bedding" chore; bedding is a side effect of `manage_litter`. Discoverable from the chore label but not named after the state it fixes.
- Chore labour capacity is a direct-charge counter with overtime, not a full work-order binding in this path; work-order binding applies to other herd work.
