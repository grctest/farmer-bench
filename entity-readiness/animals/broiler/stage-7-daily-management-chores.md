# Stage 7 — Daily management chores (best and worst)

**Stage verdict:** Partially functional. Care tasks and species chores are live, paid and ledgered, but the brooder/litter chores write fields the tick never reads, and neither task path enforces one-claim-per-tick.

## What the stage must do

Daily feed/water checks, bedding refresh, mortality pickup and prompt vet response; skipped chores leave a recoverable/observable state, never silently apply a benefit; chores bind qualified worker or contractor capacity; `ROUTINE_PROCEDURES` and `CARE_TASK_SPECS` include broiler-relevant tasks; a scheduler/Night caller runs them through `advanceHerdDetail`; a care task cannot be claimed twice in a tick.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| `CARE_TASK_SPECS` includes feed/water/bedding/clean/vet/dispose | `care.ts:48-117` | source-verified |
| `husbandry_task` tool live, pays cost, records ledger, credits reserves | `tools/registry/animal-care.ts:215-304`; `care.ts:292-357,379-457` | source-verified |
| Broiler-specific chores in `SPECIES_CHORES` | `species-husbandry.ts:92-135` (`check_brooder`, `manage_litter`) | source-verified |
| `ROUTINE_PROCEDURES` broiler coverage = `tag_id` only | `routine-husbandry.ts:26-80` | source-verified (gap) |
| `advanceHerdDetail` live Night/tick caller | `livestock-tick.ts:1231-1258`; `labor-system.ts:605` | source-verified |
| `check_brooder` writes `speciesDetail.brooderTempC`, tick reads `herd.brooderTempC` | `species-husbandry.ts:300-311` vs `livestock-husbandry.ts:287-304` | source-verified (gap) |
| `manage_litter` writes `speciesDetail.litterConditionPct`, tick reads `care.lastBeddingDay` | `species-husbandry.ts:202-208` vs `livestock-husbandry.ts:361-371` | source-verified (gap) |
| No per-tick care-task dedup (except collect_eggs) | `care.ts:292-357`, `species-husbandry.ts:195-208` | source-verified |
| Work-order capacity binding for chores | `lat.md/scheduler.md:11` says feed/water/herd-work mutate directly, bypass capacity | committed-artifact |
| Runtime double-claim rejection | not re-probed | not re-probed |

## Full trace

**Public tool / action + schema.** `husbandry_task` (`tools/registry/animal-care.ts:215-304`), domain `livestock`, `available: state.livestock.length > 0`, prerequisite `livestock`, phase M/A/E; accepts `task`/`action`/`type`, `herdId`, `inventoryLotId`, `instructionText`; `isCareTask` validates against `CARE_TASKS`. `perform_species_chore` / `register_species_detail` / `get_species_status` (`tools/registry/species-husbandry.ts:16-84`) with `choreId`/`chore`. `manage_livestock action:feed/water/collect` also mutate reserves directly (`livestock.ts:8-55`).

**Registration / availability predicate.** One `husbandry_task` entry and one `perform_species_chore` entry; both provider-visible. `perform_species_chore` has no state predicate but checks species/detail kind (`species-husbandry.ts:183-185`).

**Handler.** `husbandry_task.invoke` (`:227-304`) checks cash for `CARE_TASK_SPECS[task].costCents`, posts cost via `payCost`, then `recordCareTask` (`care.ts:292`) and `creditCareReserves` (`:379-457`). `perform_species_chore.invoke` (`:44-55`) calls `performSpeciesChore` (`species-husbandry.ts:169-342`), which checks cash, species kind, applies a `SpeciesDetailState` patch, posts `{labor debit, cash credit}`, and bumps health by `profile.healthDelta`.

**Engine mutation.** Care ledger `herd.care.recentTasks` and `lastFed/lastWaterCheck/lastBedding/lastVet/lastInspection` stamps (`care.ts:316-346`); `healthPct` += `healthDelta` (`:351-355`); feed credits inventory-backed (`:407-456`), water credits reserve freely (`:398-405`). Species-chore patch goes only to `herd.speciesDetail` (`species-husbandry.ts:300-311`). `advanceHerdDetail` attaches cohorts/individuals on detail rulesets (`livestock-detail-tick.ts:107-453`).

**Scheduler / Night caller.** `advanceSpeciesChoresNight` (`labor-system.ts:605`) publishes due work; `advanceHerdDetail` runs from `advanceHerdForTick` (`livestock-tick.ts:1231`) on each tick for cohort/individual detail. Care chores themselves are synchronous tool mutations — no work-order capacity binding (scheduler doc explicitly notes feed/water bypass capacity accounting).

**Persisted state + invariants.** `herd.care` (≤20 records `MAX_CARE_TASK_RECORDS`), `herd.speciesDetail` bounded fields (`invariants-extra.ts:439-445`), `healthPct` 0–100. All pass.

**Observation / alert.** `get_herd_status` publishes care-due reasons via `careStatus` (`lat.md/livestock.md:11`); `speciesChoreAlerts` and `get_species_status` show due chores (`species-husbandry.ts:394-476`; `tools/registry/species-husbandry.ts:79`); `CARE_OVERDUE` notice (`livestock-tick.ts:335-351`).

**Ledger / NAV settlement.** Costs post to `CARE_EXPENSE_ACCOUNT`/`labor` and cash (`animal-care.ts:267-272`; `species-husbandry.ts:312-328`). No benefit is silently applied without a ledger stamp, but repeated claims are not blocked (BR-08).

**Exact source symbols.** `CARE_TASK_SPECS` `care.ts:48`; `recordCareTask` `:292`; `creditCareReserves` `:379`; `ROUTINE_PROCEDURES` `routine-husbandry.ts:26`; `SPECIES_CHORES` `species-husbandry.ts:92`; `performSpeciesChore` `:169`; `advanceHerdDetail` `livestock-detail-tick.ts:107`. All `source-verified`.

## Gate detail

- **Exposed / Reachable / Executed:** pass — paid, ledgered, real handler calls.
- **Effective:** partial — feed/water/bedding/vet care works; brooder/litter chore effects do not reach the fields the tick penalizes (BR-07); `ROUTINE_PROCEDURES` has no broiler procedure (BR-12).
- **Observable/recoverable:** pass — due-work and overdue notices; failures return typed codes.
- **Settled/durable:** pass. **Repeatable/economical:** partial — no one-claim-per-tick guard (BR-08); runtime not re-probed.

## Findings touching this stage

BR-07 (Medium), BR-08 (Medium), BR-12 (Low). See `findings-and-fixes.md`.
