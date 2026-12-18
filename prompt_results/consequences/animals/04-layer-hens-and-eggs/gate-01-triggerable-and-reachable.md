# Gate 1 - Triggerable and reachable

**Gate verdict: PASS** (every required layer case has a public or Night entry point).

| Trace field | Evidence |
|---|---|
| Public tool/action and schema | `buy_livestock` (`speciesId/head/housing/housingId/facilityId`, `src/farmbench/tools/livestock/registry-livestock-sales.ts#buyLivestock`); `manage_poultry` actions `register,set_eggs,place,light,molt,status` (`src/farmbench/tools/registry/poultry.ts#poultryToolEntries`); `register_species_detail`, `perform_species_chore` (`check_brooder, manage_litter, collect_eggs, ...`), `get_species_status`, `dispose_contaminated_eggs` (`src/farmbench/tools/registry/species-husbandry.ts#speciesHusbandryToolEntries`); `manage_livestock` actions incl. `feed, water, collect, treat, sell, movement, report_disease, standstill_status, depopulate` (`src/farmbench/tools/livestock/registry-livestock.ts#MANAGE_LIVESTOCK_ACTIONS`); `sell_product` (`src/farmbench/tools/registry/markets.ts` -> `sellLivestockProduct`); `process_livestock` (`src/farmbench/tools/registry/animal-care.ts#animalCareEntries`); herd-health tools (`schedule_health_programme`, `run_herd_diagnostic`, `get_herd_health_status`). |
| Registration/availability predicate | `manage_livestock` and the livestock mutation group are advertised only once `hasDomain(state,'livestock')` (`src/farmbench/tools/registry.ts#availableToolsForState`); the opening farm already has `H-001`, so the group is live at day 1. `manage_poultry`, `perform_species_chore` etc. carry no extra availability predicate. `sell_product` is also exposed for processed goods on a farm without livestock. |
| Handler | `manageLivestock` -> `LIVESTOCK_ACTION_HANDLERS` (`feed`, `collect`, `water`, `sell`, ...) then follow-up/husbandry/depth layers; `poultryToolEntries.invoke`; `speciesHusbandryToolEntries.invoke`. |
| Engine mutation | `src/farmbench/engine/livestock.ts#updateLivestock`; `src/farmbench/engine/poultry.ts#registerPoultryCycle`, `#setIncubatorEggs`, `#placeChicks`, `#setLayerLightProgram`, `#startForcedMolt`; `src/farmbench/engine/species-husbandry.ts#registerSpeciesDetail`, `#performSpeciesChore`; `src/farmbench/tools/livestock/registry-livestock-followups.ts#reportDiseaseFollowup`, `#depopulateFollowup`, `#movementFollowup`. |
| Scheduler/Night caller | `src/farmbench/engine/labor-system.ts#runNightDomainPasses` calls `advanceHatcheryNight`, `advanceLayerProgramNight`, `advanceSpeciesChoresNight`, `advanceHerdIncidentsNight`; `src/farmbench/engine/livestock.ts#createLivestockSystem` calls `advanceHerdForTick` every phase (mortality/SEIR settle on Night). |
| Persisted state | Opening `H-001`: head 60, value 48,000c, `feedReserveKg 0`, `waterReserveL 0`, health 100, `productUnits 0`, `manureKg 0`, `daysSinceBirth 126`, no `poultryCycle`, no `speciesDetail`, no `care` ledger, no `housingId` (`src/farmbench/engine/scenario.ts#LIVESTOCK`). Opening inventory `L-002` layer-ration 2,000 kg, `L-003` straw-bedding 1,000 kg; structure `water_system` exists at condition 70. |
| Observation/alert | `get_observation` via `src/farmbench/engine/observe.ts#buildObservation`; species/poultry alerts fan in through `src/farmbench/engine/observe-views.ts` (`speciesChoreAlerts`, `poultryAlerts`, `poultryNextActions`); `get_herd_status` publishes `careStatus`. |
| Recovery action | feed (`manage_livestock action=feed`), water fill (`action=water waterAction=fill`), chores (`perform_species_chore`), collection (`action=collect` or `collect_eggs`), treatment (`action=treat`), standstill/status/depopulate (`action=standstill_status`, `action=depopulate`). |
| Buyer/disposal gate | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`; `src/farmbench/engine/food-safety.ts#lotFoodSafetyBlock`; `#disposeContaminatedEggs`. |
| Ledger/NAV settlement | `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/livestock-value.ts#removeHeadAndValue`, `#livestockSaleBookValueEntries`; `src/farmbench/engine/scoring.ts#computeNav`, `#forcedLiquidationNav`, `#scoreFarmRun`. |
| Exact source symbol | See rows above. |
| Evidence class | source-verified for every row; committed-artifact for the catalog layer entry and the opening descriptor. |

## What is proven

- **Buy / add head**: `buyLivestock` enforces the species cap (`HERD_CAPACITY_CAPS.layer = 1500`),
  the optional housing structure's `checkHousingCapacity`, and the optional manure facility's
  `design_head_capacity`. Caller `ageDays`/`daysSinceBirth`/`adult`/`bred` are echoed as
  ignored; a layer purchase starts at the growth-curve maturity age.
- **Poultry lifecycle**: `registerPoultryCycle` seeds one laying batch backdated by 126 rearing
  days (with `ageOffsetDays` when the calendar clamps), so the opt-in does not suppress eggs for
  126 days. `set_eggs`, `place`, `light`, `molt`, `status` are all registered.
- **Husbandry chores**: the species gate maps `layer`/`broiler` to `poultry`; every chore has a
  handler in `performSpeciesChore`. Performing a chore also implicitly creates the species-detail
  seam (`detail = herd.speciesDetail ?? { kind }`).
- **Feed/water/litter/collection/disease/overcrowding** are all reachable: feed from the opening
  `L-002` lot, water through the opening `water_system`, litter/floor eggs through the Night pass,
  disease through the seeded draw (`advanceHerdDisease`), HPAI through either the realism draw or
  `report_disease high_path_ai` with a persisted disease record, and overcrowding up to 100% of
  the 1,500 cap (the tick prices density above 0.85).

## What is not proven / gaps

- No runtime call was made, so "reachable" is proven from registry + handler + engine wiring, not
  from an executed tool call.
- The catalog descriptor `coop + range` is not realized in the opening state (no housing), so the
  free-range branch needs an agent-built structure; see `findings-and-fixes.md` FB-LY-12.
- Above the sentinel cap, per-bird claims for a >2,500-bird flock are bounded by design; the
  opening 60-bird flock is below the cap.
