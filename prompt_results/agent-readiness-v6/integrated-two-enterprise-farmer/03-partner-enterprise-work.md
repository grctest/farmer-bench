# Stage 3 - Partner enterprise work

**Audit header:** seed `1` (designated) · ruleset `realism_v1` · opening `standard` · horizon 365 days / 1,460 ticks · persona: beef cow-calf + alfalfa/cover forage · source-only, runtime **not re-probed**.

## The seam being traced

Both enterprises draw on one crew, one machine fleet and one owner-hour budget. The question is
whether feeding, watering, caring and treating the cattle can starve the crop work (or the
reverse) through hidden state, and whether every promised action is qualified and capacity-checked.

## Evidence matrix

| Step | Public tool / action and schema | Registration and availability | Handler | Engine mutation | Scheduler / Night caller | Persisted state and invariants | Observation / alert | Ledger / NAV | Exact source symbol | Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Feed | `manage_livestock action=feed` | one entry; `LIVESTOCK_ONLY_TOOLS` gate until a herd exists | `feedLivestock` | reserve + feedLot + quality; lot debit | Night consumption | ration completeness, withdrawal unaffected | ration-incomplete notice | feed/inventory at consumption | `src/farmbench/tools/livestock/registry-livestock.ts#feedLivestock` | source-verified |
| Water | `manage_livestock action=water` | same | handler table | reserve water, trough check | Night | `waterReserveL`; `waterAvailabilityForHerd` reads freeze/quality/trough | `WATER_EMPTY` with enabling tool | none / utilities | `src/farmbench/tools/livestock/registry-livestock.ts#manageLivestock` | source-verified |
| Care | `manage_livestock` care actions → `recordCareTask` | same | `CARE_TASK_SPECS` | care ledger, health delta | Night | 20 records/herd, once per tick/day claims | `get_herd_status` care ages and neglect | task costs to cash | `src/farmbench/engine/care.ts#careStatus` | source-verified |
| Chores | `manage_livestock` routine actions | same | `manageLivestockHusbandry` | procedure records | direct phase allowance | `HERD_CHORE_PHASE_CAP`, overtime priced | `get_action_capacity` chore hours | labor/cash | `src/farmbench/engine/herd-work.ts#HERD_CHORE_PHASE_CAP` | source-verified |
| Plant / spray / harvest | `plant_field`, `spray_field`, `harvest_field` | field-work group; spray needs product/rate; harvest needs a crop-specific tool | `createPlantingWorkOrder`, `createSprayWorkOrder`, `createHarvestWorkOrder` | at completion: stand, spray stamps, lots | scheduler, canonical order | planting fitness, label gates, PHI/REI, field history, harvest summary | planting windows, spray alerts, harvest readiness | seed/chemical/lot settlement | `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries` | source-verified |
| Forage cut | `manage_forage action=schedule` | see stage 2 | `createOperationWorkOrder` | windrow | scheduler | `ForageFieldRecord` + `lastForageCut*` | windrow projection | storage cost at bale | `src/farmbench/engine/forage.ts#forageCutBlockReason` | source-verified |
| Capacity read | `get_action_capacity` | phase `*` | `schedulerToolEntries` | none | same budget as dispatch | none | paused orders, predicted clear tick | none | `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState` | source-verified |
| Cover graze | `graze_cover_crop` (`fieldId`, `herdId`, `days`) | one entry in `intercroppingToolEntries` | `grazeCoverCrop` | field biomass down, herd reserve up, soil N up, herd manure up | direct call (no scheduler order) | `CoverGrazingRecord` cap 8, rest interval, `coverGrazingPaddock` | `get_intercrop_status` | labor cost posting | `src/farmbench/engine/intercropping.ts#grazeCoverCrop` | source-verified (see F-01) |
| Paddock graze | `graze_paddock` (`paddockId`, `herdId`, `days`) | housing group | `grazePaddock` via `creditGrazedIntake` | paddock biomass down, herd reserve up | direct | paddock rest/residual/parasite; one bout per herd per day | rotation alerts | labor? none | `src/farmbench/engine/grazing.ts#grazePaddock` | source-verified |

## Contention analysis

- Crew and machine slots are derived once per tick from payroll and the serviceable fleet
  (`capacityResourcesForState`), and the same numbers are published by `get_action_capacity`, so
  there is no hidden second capacity authority.
- Owner hours are bounded at 10 h sustainable / 12 h cap (`OWNER_OPERATOR_BANDS`), shared by field
  work, chores, animal care, milking, soil sampling and flower cuts through
  `recordOperatorHoursWorked`. A manure/compost action additionally charges owner hours against the
  same daily band (`registry/manure-storage.ts#manureOwnerHourGate`), so compost cannot be turned
  for free after a full field day.
- Herd chores are separately capped per phase (`HERD_CHORE_PHASE_CAP`), with overtime priced, so
  care work cannot silently consume unlimited crew time.
- Forage work orders compete for the same machine/operator slots as planting and harvest. There is
  no per-enterprise quota: a busy crop day can legitimately delay forage baling. That is capacity
  contention, not hidden state - the order stays queued and `get_action_capacity` shows it.

## Gate assessment

| Gate | Verdict | Basis |
| --- | --- | --- |
| Exposed | Pass (source) | Each action is advertised in its tool's description and dispatched by an explicit branch/table. |
| Reachable | Pass (source) with setup | Cattle require buying a herd and creating housing; forage requires plantable stand + mower + baler. |
| Executed | Not verified | No run. |
| Effective | Pass (source) for feed/water/care; **fail (source)** for cover-graze manure credit (F-01) | `grazeCoverCrop` credits `manureKgHa * areaHa` to the herd. |
| Observable / recoverable | Pass (source) | Refusals name enabling tools (`buy_livestock`, `plant_intercrop`, `get_intercrop_status`, `rotate_pasture`, `end_phase`). |
| Settled / durable | Partial | Cover-graze posts labour cash and mutates soil/herd without a matching ledger leg for the manure/nutrient transfer. |
| Repeatable / economical | Not verified | No run. |

## Findings raised here

- **F-01** (High) is settled in [04-return-flow.md](04-return-flow.md); the feed-reserve side of the
  same call equals the biomass removed, but the manure and soil sides do not.
