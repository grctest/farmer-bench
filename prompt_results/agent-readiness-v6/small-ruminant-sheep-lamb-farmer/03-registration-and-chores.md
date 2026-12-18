# Stage 3 — Registration and chores

## Scope

`register_species_detail`, `perform_species_chore` for small-ruminant and guardian-dog
chores, `manage_livestock feed/water/minerals`, and `husbandry_task`. Checks species
gates, paid intervals, care stamps, egg/litter irrelevance for sheep, dog-walk
attribution, and copper-safe mineral behaviour.

## Evidence matrix

| Public tool / action | Registration & availability | Handler → engine mutation | Persisted state / read | Evidence |
| --- | --- | --- | --- | --- |
| `register_species_detail` (`herdId`) | `speciesHusbandryToolEntries` order 94.6, phase `M/A/E` | `species-husbandry.ts#registerSpeciesDetail` | Sets `speciesDetail = { kind }`; rejects unknown herd, wrong species, second registration | source-verified: `src/farmbench/tools/registry/species-husbandry.ts:22-39`; `src/farmbench/engine/species-husbandry.ts:804-823` |
| `perform_species_chore` (`choreId|chore`, `herdId`, `operatorId`, `skill` echoed only on rejection) | same group order 94.7, phase `M/A/E`; required alternative `choreId|chore` | `species-husbandry.ts#performSpeciesChore`; operator gate `routine-husbandry.ts#stockOperatorQualified` | `speciesDetail` stamps, `healthPct`, `care.recentTasks`, `predation.guardianWalk*`, `yardSiting`, `waterReserveL`, egg lot; labour/cash ledger | source-verified: `registry/species-husbandry.ts:40-77`; `engine/species-husbandry.ts:275-595` |
| Published chores | `SPECIES_CHORES` | hoof check 1,600c/60d/+2; parasite check 1,800c/45d/+3; guardian walk 800c/7d/+1; repair yard 12,000c/30d; water yard 400c/1d; mortality pickup 1,200c/7d; poultry chores | intervals are read by alerts and Night, **not** by the action | source-verified: `engine/species-husbandry.ts:176-240` |
| Species gate | `detailKindFor` | layer/broiler→poultry, sheep/doe/goat→small_ruminant, guardian_dog/dog→working_dog; `mortality_pickup` allowed for any detail kind | `WRONG_SPECIES` otherwise | source-verified: `engine/species-husbandry.ts:264-292` |
| Claim guard | one chore per phase | Second call in same `year/day/phase` → `PRECONDITION_FAILED` | `lastChoreId/year/day/phase` | source-verified: `engine/species-husbandry.ts:296-311` |
| `manage_livestock action=feed` | `LIVESTOCK_ACTION_HANDLERS.feed` | `feedLivestock`: ration completeness (`SPECIES_RATIONS.sheep` requires `hay`+`sheep-mineral`, forbids `mineral-mix`), copper assessment, care task | reserves, mineral, material-vector stamps, ledger | source-verified: `registry-livestock.ts:513-1139`; `engine/livestock-ration.ts:73-78` |
| `manage_livestock action=water` | handler | `waterLivestock` → `creditCareReserves` (capped at one day of need) | `waterReserveL` | source-verified: `registry-livestock.ts:2083+`; `engine/care.ts:615-651` |
| `manage_livestock action=minerals` | `mineralsFollowup` | Consumes `mineral-mix`/`sheep-mineral` kg; sheep on cattle mineral → `assessCopperPoisoning` → `applyCopperPoisoning` (deaths, withdrawal, vet cost), code `COPPER_TOXICITY` | minerals, treatments, head, ledger | source-verified: `registry-livestock-followups.ts:688-891`; `engine/livestock-nutrition.ts:558-635` |
| `husbandry_task` (`task`, `herdId`, `operatorId`, `instructionText`, ...) | `animalCareToolEntries` order 90, phase `M/A/E`, available when livestock exist | `registry/animal-care.ts` large handler; care specs `care.ts#CARE_TASK_SPECS` | care ledger, reserves, health, wool lot on shear, disposal, ledger | source-verified: `registry/animal-care.ts:360-872`; `engine/care.ts:40-162` |

## Trace

1. **Exposed.** `register_species_detail`, `perform_species_chore` and
   `get_species_status` are each registered once. `perform_species_chore` is not in
   `LIVESTOCK_ONLY_TOOLS`, so it stays visible even without livestock (it then answers
   `UNKNOWN_HERD`).
2. **Reachable.** Registration is free and immediate. Chores are cash-gated
   (`INSUFFICIENT_FUNDS`). A herd may perform a chore without registering first: the
   handler creates `speciesDetail` on the fly (`detail = herd.speciesDetail ?? { kind }`
   and the final patch writes it), matching the tool description "Performing a chore also
   enables the seam."
3. **Executed.** Cash is posted to `labor`/`cash` through `postLedgerEntry`; the chore
   stamp and health delta are written to the herd.
4. **Effective.** Health deltas land; hoof/parasite checks stamp the shared care ledger
   (`foot_trim` / `deworm`), which feeds care status and welfare. Guardian walk writes
   both `speciesDetail.lastGuardianWalk*` and (when the dog herd has a predation seam)
   `predation.guardianWalk*`, which `guardianWalkReduction` reads for deterrence.
5. **Observable.** Alerts name the enabling tool; `get_species_status` counts due rows.
   Night emits `SPECIES_CHORE_MISSED` notices.
6. **Settled.** Balanced labour/cash posting; `finance.cashCents` from the ledger.
7. **Repeatable.** One claim per chore per phase; nothing stops a second phase.

## Gaps recorded at this stage

- **Published intervals are not enforced.** `performSpeciesChore` checks only the
  per-phase stamp; `intervalDays` is consulted only by `speciesChoreAlerts` and the Night
  expiry loop. `hoof_check` can therefore be repeated in every phase for +2 health each
  (1,600c) and `parasite_check` for +3 (1,800c), bypassing the 60/45-day cadence.
  `source-verified`: `engine/species-husbandry.ts:296-311, 742-771, 988-1012`.
- **No herd-chore phase cap or crew-hour binding.** Unlike `husbandry_task` and
  `manage_herd_work`, `perform_species_chore` neither reserves crew hours nor counts
  toward `HERD_CHORE_PHASE_CAP`; its only bound is the per-chore phase stamp.
  `source-verified`: `registry/species-husbandry.ts:40-77` vs
  `engine/herd-work.ts:127-200`.
- **`mortality_pickup` changes nothing.** The chore charges 1,200c and stamps a date; it
  removes no carcass, records no `dispose` care task and clears no deadstock gate.
  `source-verified`: `engine/species-husbandry.ts:233-239, 531`.
- **Caller `skill` is not echoed on success.** `ignoredArgs` is built but only returned in
  the `OPERATOR_NOT_QUALIFIED` branch. `source-verified`:
  `registry/species-husbandry.ts:54, 55-67, 71-74`.
- **Guardian walk needs the dog herd's own predation seam.** The walk writes the
  deterrence stamp only when `herd.predation !== undefined`; `guardianWalkReduction` reads
  only `herd.predation`; `assign_guardian` then fails `GUARDIAN_WALK_STALE`. No alert or
  error names `manage_predation register` on the dog herd. `source-verified`:
  `engine/species-husbandry.ts:474-490, 602-643`; `engine/predation.ts:301-350, 713-741`.
- **Copper-safe path works.** `sheep-mineral` is the recommended product, and
  `mineral-mix` on sheep is either refused as a feed hazard (unless `allowHazard`) or
  booked as poisoning with deaths/withdrawal. `source-verified`:
  `engine/livestock-nutrition.ts:558-699`; `registry-livestock.ts:1040-1075`.

## Stage verdict

**Partially functional.** Chores and minerals are real state-changing actions with correct
species and copper gates, but the published cadence is advisory only, the mortality chore
is a paid no-op, and the guardian-dog deterrence chain hides a required registration.
