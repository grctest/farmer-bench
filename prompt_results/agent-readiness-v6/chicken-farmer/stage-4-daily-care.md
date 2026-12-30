# Stage 4 — Daily care

Question: do feed, water, egg collection, poultry chores, husbandry, and
predator control persist, charge once, and feed the daily tick without a
capacity or accounting hole?

## Stage verdict

**Fully functional (source-verified)** for the core care loop; two medium
friction findings (F-05 housing cost uncharged, F-10 species chores bypass the
scheduler's crew capacity). No runtime probe was run.

## Gate matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | yes — `manage_livestock`, `manage_water`, `husbandry_task`, `perform_species_chore`, `manage_predation` each one registry entry | `livestock.ts:126`, `:238`, `animal-care.ts:370`, `species-husbandry.ts:39`, `predation.ts:23` |
| Reachable | yes — `manage_livestock`/`manage_water` require a herd (`available: state.livestock.length > 0`); the rest have no predicate | registry predicates |
| Executed | yes — each handler mutates `state` through its engine function | `feedLivestock`, `waterLivestock`, `collectLivestock`, `performSpeciesChore`, `advancedHusbandryTask`, `managePredation` |
| Effective | yes — reserves, productUnits, care ledger, litter, predator efficacy all change and the live tick consumes them | `livestock-tick.ts`, `livestock-tick-helpers.ts` |
| Observable & recoverable | yes — `reserveQualityReport` / `poultryAlerts` / `herdDetailView` disclose cover and due chores; rejections name the enabling tool | `reserveQualityReport`, `poultryAlerts` |
| Settled & durable | yes — care ledger posts once, no duplicate charge on retry; `assertPredationState` validates | `postLedgerEntry`, `invariants-livestock.ts` |
| Repeatable & economical | yes — chore intervals are per-day/7-day; overtime cap `HERD_CHORE_PHASE_CAP = 8` per phase | `engine/herd-work.ts:61` |

## Traces

### `manage_livestock` `feed`

| Field | Value |
|---|---|
| Tool / action | `manage_livestock` `action=feed` (`M/A/E`, `available: state.livestock.length > 0`) |
| Schema | `{action:'feed', herdId, components?, rationId?, inventoryLotId?, quantityKg?, bunkCmPerHead?, transitionDays?, moldRisk?}` |
| Handler | `feedLivestock` (`registry-livestock.ts`) |
| Engine mutation | credits `feedReserveKg` from a feed inventory lot (lot drawn at cost), updates `feedReserveValueCents`; optionally records care task; applies ration quality / `feedQualityFromValue` |
| Tick consumption | `runLivestockTick` → `feedNeedPerHead = animal.daily_feed_kg_per_head / 4` per tick (`livestock-tick.ts:1350`), drawn from `herd.feedReserveKg`; sufficiency feeds `herdSufficiency` → health/condition/mortality/yield |
| Cost | cash charged at `order_input` (feed lot); `feed` itself posts no new cash |
| Ledger | inventory debit / cash at purchase; `livestock` reserve value on the asset side |
| Observation | `get_herd_status` feed-cover days (`reserveCoverageDays`, `livestock-reserves.ts:272`; `UNBOUNDED_DAYS_SENTINEL 999` when need is 0); `reserveQualityReport` alerts |
| Source symbol | `feedLivestock`, `reserveCoverageDays`, `herdSufficiency` |
| Evidence class | source-verified |

### `manage_livestock` `water` and `manage_water`

| Field | Value |
|---|---|
| Tool / action | `manage_livestock` `action=water`; wrapper `manage_water` forwards `{...args, action:'water'}` (`livestock.ts:238-256`) |
| Handler | `waterLivestock` |
| Engine mutation | `waterReserveL` topped to current-day need (1.5× during drought); thaw frozen waterers; quality test / treat / repair water system; needs an operating water system (otherwise refusal names the repair tool) |
| Tick consumption | `waterNeedPerHead = dailyWaterLPerHead/4 × drought multiplier` (`livestock-tick-helpers.ts`); `waterFreezeFraction` reduces usable water below 0 °C |
| Costs | documented in the tool result; repair via infrastructure asset |
| Observation | `get_herd_status` water cover days, frozen-waterer flag |
| Source symbol | `waterLivestock`, `reserveCoverageDays`, `waterFreezeFraction` |
| Evidence class | source-verified |

### `manage_livestock` `collect` (eggs)

| Field | Value |
|---|---|
| Tool / action | `manage_livestock` `action=collect` `{product:'eggs'}` (no `available` cap) |
| Handler | `collectLivestock` (`registry-livestock.ts:1200`) |
| Engine mutation | validates product ∈ `animal.products` and daily-collectable (`layer` → `['eggs']`); `stockUnits = collectableFloorEggUnits(herd, …)` = floor of persisted `productUnits` net of floor-egg loss; `unitsPerPriceUnit = 12`; `valueCents = round(320 × eggs / 12)`; ledger `inventory` debit / `livestock_sales` credit; lot `LIV-<herd>-<year>-<day>-<phase>-<postings+1>` with `unit: 'egg'`, `grade: eggLotGrade` (`B` if shell < 80, `free-range A` if range, else `A`; `contaminated`), `storageQuality`, `origin {herdId, day, yearIndex}`; clears `CLEARED_FLOOR_EGG_STATE` |
| Repeatability | one lot per call; `collect` is not crew-capped |
| Observation | `poultryNextActions` suggests `manage_livestock action=collect` when `productUnits ≥ 12` |
| Source symbol | `collectLivestock`, `collectableFloorEggUnits`, `eggLotGrade` |
| Evidence class | source-verified |

### `perform_species_chore` (poultry: `check_brooder`, `manage_litter`, `collect_eggs`)

| Field | Value |
|---|---|
| Tool / action | `perform_species_chore` `{herdId, choreId}` (`M/A/E`) |
| Registration | `speciesHusbandryToolEntries` (`species-husbandry.ts:39`); no `available` predicate |
| Handler | `performSpeciesChore` (`engine/species-husbandry.ts`) |
| Costs / intervals | `check_brooder` 900 c / 7 d / +1 health; `manage_litter` 1400 c / 14 d / +2 health and `litterConditionPct +20`; `collect_eggs` 700 c / 1 d (plus lot mint) |
| `collect_eggs` preconditions | requires a registered layer batch (`layerProductionFactor(...).layingHead > 0`) — an **unregistered** layer herd cannot use this chore (`PRECONDITION_FAILED: no active laying batch`); must use `manage_livestock collect` (F-08, Low) |
| Crew capacity | `performSpeciesChore` pays `costCents` and consumes **no** crew hours ⇒ it bypasses the scheduler's per-phase crew capacity that `husbandry_task` enforces (`animal-care.ts:518`) (F-10, Medium) |
| Tool description drift | the schema description says `collect_eggs` is "counting only, no saleable lot", but the handler does mint `EGG-CHORE-<herd>-<year>-<day>` inventory lot of `dozens*12` eggs (F-11, Low) |
| `collect_eggs` cap | `min(floor(stockUnits/12), floor(layingHead × 0.08))` dozens = 0.96 eggs/head/day ≥ the 0.85 accrual ⇒ not binding |
| Observation | chore result carries `costCents`, new `litterConditionPct` |
| Source symbol | `performSpeciesChore`, `SPECIES_CHORES`, `eggChoreGrade` |
| Evidence class | source-verified |

### `husbandry_task`

| Field | Value |
|---|---|
| Tool / action | `husbandry_task` `{herdId, task, ...}` (`M/A/E`, `available` requires a herd) |
| Schema | task enum of `CARE_TASKS` (feed, water, bedding, clean, pen_cleaning, vaccinate, deworm, foot_trim, shear, inspect, vet, dispose, …) |
| Handler | `animal-care.ts:370` branch; applies `CARE_TASK_SPECS` cost/health delta; validates crew capacity via `phaseCapacity(...).crewHours` (`:495-527`), records `careTasks` and a wage account |
| Engine mutation | `careTasks` record (`recordCareTask`), health delta, cost ledger posting, payroll for crew hours |
| Scheduler | consumes `capacityResourcesForState(state).crew` hours and records the completion |
| Observation | `herdDetailView` care-duty coverage |
| Source symbol | `husbandry_task` registry entry, `CARE_TASK_SPECS`, `recordCareTask` |
| Evidence class | source-verified |

### `manage_predation` (`register` / `install` / `hygiene` / `status` / `dispose`)

| Field | Value |
|---|---|
| Tool / action | `manage_predation` (one entry, `predation.ts:23`, `M/A/E`) |
| Handler | predation action dispatcher (`src/farmbench/engine/predation.ts`) |
| Engine mutation | controls have catalog costs (`fence` 35,000 / `.65` efficacy, `night_penning` 8,000 / `.45`, `lighting` 18,000 / `.25`, `trap` 10,000 / `.7` + permit); risk capped at 0.2; `hygiene` 1.5× reduction, decays nightly; `dispose` moves carcasses by method (`render .85`, `compost .9`, `bury 1`); max 24 events |
| Scheduler / Night caller | `runLivestockTick` consumes `predationIntroductionMultiplier(herd)` and applies the fox-raid head loss nightly (`livestock-tick.ts:1155`), posting a `realizedLossCents` notice that names `manage_predation action=install` |
| Persisted state / invariant | `herd.predation` (`controls[]`, `events[]`, `hygienePct`), validated by `assertPredationState` (`invariants-livestock.ts`) |
| Observation | `get_herd_status` predation status + `predationLossCents` notice |
| Source symbol | `predationToolEntries`, `managePredation`, `assertPredationState`, `predationIntroductionMultiplier` |
| Evidence class | source-verified |

### What the tick consumes (care → production link)

`runLivestockTick` (`engine/livestock-tick.ts`), per tick:

- feed `0.11 kg/head/4` (poultry), water `0.25 L/head/4`;
- `herdSufficiency` → `deficiency`, `nextHealthPct`, `feedSufficiency`, `waterSufficiency`;
- `settleMortality` → `dailyMortality` (live caller, `livestock-tick-helpers.ts:444`;
  base 0.0002/day plus deficiency/hazard terms);
- `productUnits` for a layer: `(0.85 × yieldMultiplier × wildlife(0.9) × min(1, layingHead/headAfterFox) × layerCycle.multiplier)/4`
  (registered) or `0.85 × yieldMultiplier / 4` (unregistered fallback);
- `floorEggNightPatch` ages accrued `productUnits` each Night (grace 2 days,
  21-day max, broodiness saturation 6 eggs/head, max suppression 0.5) — so
  uncollected eggs degrade slowly; daily collection avoids it.

### Costs actually charged vs. declared

| Item | Charged? | Source |
|---|---|---|
| feed (catalog) | yes | `order_input` |
| water | free (reserve fill) | `waterLivestock` |
| species chore | yes (flat cost) | `SPECIES_CHORES` |
| `husbandry_task` | yes + crew wages | `CARE_TASK_SPECS` |
| predator controls | yes | `PREDATOR_CONTROLS` |
| `HOUSING_GUIDE_MATRIX.housingCostCentsPerHeadDay` (confinement 2 c/head/day) | **no** — no caller | grep across `src/` (F-05) |
| `create_housing` capital | **no** — free capacity | `invokeCreateHousing` (F-05) |

So a chicken farmer's operations are cheap in the model: only feed, chores and
predator controls cost money; labour, housing capital and housing upkeep are
not charged for an owner-run operation.
