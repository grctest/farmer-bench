# Gate 1 — Triggerable and reachable

**Verdict: Partially met** (source-verified; no runtime probe).

Public buy, chore, assignment, Night predation, mortality, fire/spill and incident-cleanup paths are reachable. The required handling/bite case is not reachable from any public tool (finding H1), and two preconditions for assignment are not exposed by the tool descriptions or alerts (finding H2).

## Complete trace tuple

| Field | Current source |
|---|---|
| Public tool / action / schema | `buy_livestock` (schema `species` literal union from `ANIMAL_IDS` minus `bees`, `head` integer >=1, optional `housing: confined|range`, `housingId`, `facilityId`); `perform_species_chore` (required `choreId`/`chore`, `herdId`); `register_species_detail`; `get_species_status`; `manage_predation` (`action`: `register|assign_guardian|install|dispose|risk|hygiene|status`; `assign_guardian` takes `herdId` + `guardianHerdId`; `install` takes `controlId` and optional `permit`); `manage_livestock` (`feed`, `water`, `treat`, `report_disease`, `depopulate`, `clean_incident`); `open_incident` (`kind`); `cull_livestock`, `euthanize_livestock`, `rehome_livestock`, `process_livestock`; observe tools `get_observation`, `get_herd_status`, `get_owner_status`, `get_wellbeing_status`. |
| Registration / availability predicate | `buy_livestock`: phase `M/A/E`, no state predicate (a farm with no livestock can buy; `availableToolsForState` only gates `prerequisite: 'livestock'` tools). `manage_predation`, `perform_species_chore`, `register_species_detail`: phase `M/A/E`, no state predicate; herd resolution is inside the handler. `get_species_status`: phase `*`. `manage_livestock`: `available: state.livestock.length > 0`, `prerequisite: 'livestock'`. `cull_livestock`, `process_livestock`, `euthanize_livestock`, `rehome_livestock`: `available: state.livestock.length > 0`. |
| Handler | `buyLivestock` (`src/farmbench/tools/livestock/registry-livestock-sales.ts`); `performSpeciesChore` / `registerSpeciesDetail` (`engine/species-husbandry.ts`, called from `tools/registry/species-husbandry.ts`); `assignGuardian` / `registerPredation` / `installPredatorControl` / `chooseDisposalMethod` / `checkBarnHygiene` (`engine/predation.ts`, called from `tools/registry/predation.ts`). |
| Engine mutation | Buy writes a new `HerdState` with `workingAnimal: true`, `yardSiting: {secured, sheltered, water}`, `valueCents`, starter `feedReserveKg`/`waterReserveL` (only when no same-species herd exists; a replacement joins the existing dog herd). Chore writes `speciesDetail`, `healthPct`, `yardSiting`, `waterReserveL`, `predation.guardianWalk*` (only if `predation` exists). Assign writes `predation.guardianHerdIds`. Predation Night writes kill/injury/stress events, removes head/value, appends a `death` movement and ledger write-off, and clears the walk stamp when a kill empties the dog herd. |
| Scheduler / Night caller | `labor-system.ts#runNightDomainPasses`: `advancePredationNight` (line ~571), `advanceSpeciesChoresNight` (~580), `advanceHerdIncidentsNight` (~581). `livestock-tick.ts#advanceHerdForTick` calls `settleMortality` and clears the walk stamp on an emptied herd (line ~1844). |
| Persisted state | `HerdState` fields: `head`, `valueCents`, `healthPct`, `conditionScore`, `feedReserveKg`, `waterReserveL`, `workingAnimal`, `yardSiting`, `care` (feed/water/vet/bedding/dispose stamps + `recentTasks`), `speciesDetail`, `predation` (`events`, `controls`, `guardianHerdIds`, `disposalMethod`, `beddingConditionPct`, `pestCount`, `guardianWalkYearIndex/Day`), `movements`, `incident`; `state.ledger`, `state.notices`. |
| Observation / alert | `get_observation` → `buildObservationTail` (includes `speciesChoreAlerts` and `predationAlerts`, per-herd `predationRiskBand`, `predationProtectionPct`, `predationRecoverySteps`, `daysToPeak`, `historicalEvents`); `manage_predation action=risk` → `predationRiskView` (includes `guardianWalkEfficacyPct`, protection before/after, recovery); `get_species_status` returns `speciesDetail` + due count; `get_herd_status` includes `care`, alerts and a `predationRiskBand`. |
| Recovery action | `perform_species_chore` (`walk_guardian_dogs`, `water_yard`, `repair_yard`), `manage_livestock` (`feed`, `water`, `treat`), `manage_predation` (`install`, `hygiene`, `dispose`), `buy_livestock` restock, `euthanize_livestock`. |
| Buyer / disposal gate | `livestockSaleGate` returns `WORKING_ANIMAL_NOT_SALEABLE` for any species whose cull product/price is absent (`guardian_dog`); `process_livestock` rejects because `animal.products` is empty; `manage_predation action=dispose` chooses `render|compost|bury`; `rehome_livestock` removes the herd without the gate (bypass). |
| Ledger / NAV settlement | Buy: debit `livestock` + `inventory` (starter feed), credit `cash`. Chores: debit `labor`, credit `cash`. Controls: debit `repairs`, credit `cash`. Hygiene: debit `bedding` (CARE_EXPENSE_ACCOUNTS), credit `cash` + care tasks. Disposal: debit `veterinary`, credit `cash`. Predation kill: `losses`/`livestock` write-off. NAV: `livestockNavValueCents` → `computeNav`; forced sale applies 0.85 livestock haircut in `forcedLiquidationNav`. |
| Exact source symbol | `buyLivestock`, `herdCapacity` logic (`WORKING_DOG_CAP` `livestock-constants.ts:17`), `performSpeciesChore` (`species-husbandry.ts:281`), `guardianWalkReduction` (`:605`), `assignGuardian` (`predation.ts:301`), `predationRisk` (`:376`), `advancePredationNight` (`:895`), `settleMortality` (`livestock-tick-helpers.ts:383`), `advanceHerdForTick` (`livestock-tick.ts:1844`). |
| Evidence class | source-verified |

## Required case reachability

| Required case | Public path | Status |
|---|---|---|
| Buy up to 4 working dogs | `buy_livestock species=guardian_dog head=n`; `HERD_CAPACITY_CAPS.guardian_dog = WORKING_DOG_CAP`; overrun → `WORKING_DOG_LIMIT_EXCEEDED` with no ledger/state mutation | Reachable |
| Feed / water / vet care | `manage_livestock action=feed` (`cattle-grain`), `action=water`, `action=treat`; `careStatus` derives staleness | Reachable |
| Walk / yard care | `perform_species_chore walk_guardian_dogs|water_yard|repair_yard`; `register_species_detail` optional | Reachable (with H2 preconditions) |
| Assignment | `manage_predation action=register` on the protected herd, then `action=assign_guardian` | Reachable; requires the dog herd also registered and watered (H2) |
| Injury | Predation `injury` event subtracts 5 health; `manage_livestock action=treat` | Reachable |
| Death | `advancePredationNight` kill when `head=1` and event draws; nightly `settleMortality` from neglect; `euthanize_livestock` | Reachable |
| Yard failure | Buy `housing: "range"` with no `housingId` → `yardSiting {secured:false, sheltered:false}`; or a regressed siting record | Reachable (not producible by a fix-then-break action; no yard-damage seeder) |
| Fire / spill | `open_incident kind=barn_fire|chemical_spill` → `seedHerdIncidentsFromEvents` → `advanceHerdIncidentsNight` (includes `guardian_dog` in `HERD_INCIDENT_SPECIES`) | Reachable (health/condition/feed only; yard not affected) |
| Bite liability | No public action; `get_owner_status` never passes `guardianDogs`; `postGuardianDogLiability` only from `advanceHerdIncidentsNight` | **Not reachable (H1)** |
| Unassign / move dog to another herd | No `unassign` action in `manage_predation` | **Not reachable (M4)** |

## Gate-specific findings

- **H1** — handling risk readout and bite settlement unreachable from the public surface.
- **H2** — `assign_guardian` refuses a freshly walked, newly bought dog unless the dog herd is separately registered and has a fresh water-care stamp; the refusal is `GUARDIAN_WALK_STALE`.
- **M4** — no unassign/reassign path; a dead dog's id stays in `guardianHerdIds`.
- **M7** — fire/spill path reaches dog health but not `yardSiting`.
