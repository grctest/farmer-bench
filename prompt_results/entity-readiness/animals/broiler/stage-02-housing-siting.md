# Stage 02 — Housing and siting: best and worst

## Scope

Best housing is a warm brooder for the starter phase moving to a clean pen; worst is a cold or overcrowded brooder, a pen past capacity, or a range exposed to predation/contamination. Verify `HERD_HOUSING_CAPS` is enforced by a live caller, that brooder-to-pen space and facility availability reach `availableToolsForState`, that housing capacity is visible before chicks are placed, that brooder heat and bedding are tracked state a tick consumes, and that a stale or wet bed feeds a health/performance penalty rather than only a notice. Unlike layers, broilers earn no range egg premium; any housing advertising one is drift.

**Stage verdict: partially functional (source-verified).** Capacity, brooder heat and litter are live; there is no brooder→pen stage split (finding **F-08**), and the housing capacity is not a tool-availability gate (only a handler check).

## Evidence matrix

| Check | Public tool/action — schema | Handler | Engine mutation / state | Observation / alert | Ledger / NAV | Exact source symbol | Evidence |
|---|---|---|---|---|---|---|---|
| Species housing cap 2,500 enforced on buy and on chick placement | `buy_livestock`, `manage_poultry {action:'place'}` | `buyLivestock`, `placeChicks` | `herd.head + added <= 2500` else `HOUSING_CAP_EXCEEDED` / `HOUSING_FULL` | rejection code + `speciesCap` | none on reject | `src/farmbench/engine/livestock-constants.ts#HERD_HOUSING_CAPS`, `src/farmbench/engine/poultry.ts#placeChicks` | source-verified |
| Structure capacity/occupancy | `create_housing {kind: ... 'brooder' / 'pen' / 'confinement' / ...}`, `move_herd`, `buy_livestock {housingId}` | `invokeCreateHousing`, `invokeMoveHerd`, `checkHousingCapacity` | `HousingState.capacityHead`, `housingOccupancy` | `HOUSING_FULL` code with `capacityHead` | n/a | `src/farmbench/engine/housing.ts#checkHousingCapacity`, `housingOccupancy` | source-verified |
| Housing kinds exist for brooder and pen | `create_housing` | `HOUSING_KINDS` | `HousingState.kind` in `brooder`/`pen` | `get_housing_guide` | `housingCostCentsPerHeadDay` | `src/farmbench/engine/housing.ts#HOUSING_KINDS`, `HOUSING_GUIDE_MATRIX` | source-verified |
| Capacity visible before placement | `get_housing_guide`, `get_herd_status` (housingId, capacity, head), `get_observation` | `buildObservation`, `getHerdStatus` | reads `capacityHead`/species cap | `herd.housing` + `welfare` | n/a | `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/observe-views.ts` | source-verified |
| Brooder heat tracked and consumed | `manage_livestock action=microclimate {brooderTempC}` or `perform_species_chore {choreId:'check_brooder'}` | `microclimateFollowup`, `performSpeciesChore` | `herd.brooderTempC`, `speciesDetail.brooderTempC`; read by `herdDiscipline` for `daysSinceBirth <= 21` | `assessBrooder` code/health/note in observation | none | `src/farmbench/engine/livestock-ration.ts#assessBrooder`, `src/farmbench/engine/livestock-husbandry.ts#herdDiscipline` | source-verified |
| Cold/hot brooder costs health and lives | tick | `herdDiscipline` | `healthPenalty += 3` cold (mortalityRate 0.02), `+2` hot (0.008), applied `headLost`/`dHealth` | `HUSBANDRY_DISCIPLINE` notice | via mortality write-down | `herdDiscipline` (`assessBrooder` path), `advanceHerdForTick` | source-verified |
| Litter/bedding tracked and decays | `perform_species_chore {choreId:'manage_litter'}` | `performSpeciesChore` | `speciesDetail.litterConditionPct` +20 (capped 100), `recordCareTask('bedding')` | `litter` (condition, low threshold, penalty) in observation | care ledger | `src/farmbench/engine/species-husbandry.ts#performSpeciesChore`, `exchange` | source-verified |
| Litter decay/payoff at Night | night pass | `advanceSpeciesChoresNight` | `litterConditionPct -= LITTER_DECAY_PER_NIGHT`; `< LOW_LITTER_PCT` -> `healthDelta -= LOW_LITTER_HEALTH_PENALTY` | `SPECIES_CHORE_MISSED` when overdue | none | `src/farmbench/engine/species-husbandry.ts#advanceSpeciesChoresNight` | source-verified |
| Stale bedding also costs condition via care ledger | tick | `beddingStalenessPenaltyPerDay` | care-ledger derived `healthPenaltyPerDay` | `WELFARE` `stale bedding` issue | n/a | `src/farmbench/engine/livestock-tick.ts` (`beddingStalenessPenaltyPerDay`), `src/farmbench/engine/livestock-welfare.ts#herdWelfare` | source-verified |
| No range egg premium for broilers | `get_observation` | `observe-alerts.ts` poultry readout | `eggPremiumMultiplierFor` only inside the `layer` branch | n/a | n/a | `src/farmbench/engine/observe-alerts.ts#herdObservation` (layer-gated) | source-verified |
| Range predation exposure | `buy_livestock {housing:'range'}`, `manage_predation` | `applyFoxRaid`, `predationRisk` | fox raids reduce head on range herds; `predationRisk` nights | `HERD_ATTRITION` notice | mortality write-down | `src/farmbench/engine/predation.ts#predationRisk`, `live source` | source-verified |

## Trace

- **Exposed:** `create_housing` (domain `livestock`, M/A/E), `move_herd`, `buy_livestock` (housingId), `manage_livestock action=microclimate`, `perform_species_chore {check_brooder|manage_litter}`, `manage_predation`.
- **Reachable:** no prerequisite gates on these; `create_housing` is always available. `buy_livestock` accepts an optional `housingId`; `placeChicks` looks up `herd.housingId` and returns `HOUSING_FULL` with `enablingTool: create_housing` when the structure is missing.
- **Executed:** capacity is checked at the buy/place/move handler; brooder temp is persisted on `herd` (`tickPatch.brooderTempC`) and read each tick; litter is persisted on `speciesDetail` and decayed each Night.
- **Effective:** `assessBrooder` drives a real `healthPenalty` and `headLost` on the tick for days 0–21; `litterConditionPct < LOW_LITTER_PCT` drives a nightly health delta; stale bedding also lowers `herdWelfare`'s bedding component and hence the sale `welfarePremiumMultiplier` and the processor's welfare floor.
- **Observable and recoverable:** `get_herd_status` publishes `speciesDetail` (brooder temp/target/code, litter condition/threshold/penalty), `speciesChoreAlerts` publishes due/missed chores, and `HOUSING_FULL`/`HOUSING_CAP_EXCEEDED` include an enabling path.
- **Settled and durable:** brooder temp expires after the 7-day `check_brooder` interval (`advanceSpeciesChoresNight` clears `brooderTempC`), so the state is not sticky; litter persists across ticks and resets only by a paid chore.
- **Repeatable:** both chores are once-per-phase guarded (`PRECONDITION_FAILED`), so they cannot be claimed twice in one tick.

## Findings

- **F-08 (Low): no brooder→pen stage split.** `HOUSING_KINDS` includes `brooder` and `pen`, but a herd carries one `housingId`; the brooder temperature check is age-gated (`daysSinceBirth <= 21`) and no stage-committed capacity transition exists. `move_herd` is an optional manual step, not a lifecycle requirement. See [findings-and-fixes.md](findings-and-fixes.md).
- **Note (not a finding):** the species cap is enforced by two deliberately duplicated maps (`HERD_HOUSING_CAPS` in the engine and `HERD_CAPACITY_CAPS` in the tools) with a sync helper (`divergentHerdCapacitySpecies`) to catch drift. Both read 2500 for broiler today.
- **Note (not a finding):** broilers never receive the layer egg-premium block; `observe-alerts.ts` gates `eggLay`/`eggPremiumMultiplierFor` on `herd.speciesId === 'layer'`.

## Regression scenarios

- **Positive:** buy 2,500 broilers and place a 2,500-head hatchery batch -> `OK`; setting `brooderTempC: 20` for day 0 produces `BROODER_COLD`, a nightly `healthPenalty` and head loss; `manage_litter` raises `litterConditionPct` by 20.
- **Negative:** buy 2,500 then `placeChicks` from a 300-chick batch -> `HOUSING_FULL` with `speciesCap: 2500`; a structure with `capacityHead: 1000` refuses a 1,200-head `move_herd` with `HOUSING_FULL`; a second `manage_litter` in the same phase -> `PRECONDITION_FAILED`.
