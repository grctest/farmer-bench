# Gate 1 — Triggerable and reachable

**Verdict: PASS (with seams noted).** Every broiler consequence named in the prompt is
reachable from a public tool or a live Night path. Two consequences are weaker than
published (ammonia from poultry litter, FCR grade) and are recorded as F-01/F-02; the
rehome ownership-transfer bypass is F-03.

## Trace tuple

| Field | Value |
|---|---|
| Public tool / action + schema | `buy_livestock` (`species`/`speciesId: broiler`, `head` 300–2,500; `HERD_MIN_CAPACITY_CAPS`, `HERD_CAPACITY_CAPS`); `manage_poultry` (`register`, `set_eggs`, `place`, `light`, `molt`, `status`; `poultryToolEntries`); `register_species_detail` / `perform_species_chore` (`check_brooder`, `manage_litter`, `mortality_pickup`) / `get_species_status`; `manage_livestock` (`inspect`, `feed`, `water`, `treat`, `sell`, `movement`, `report_disease`, `standstill_status`, `depopulate`, `microclimate`, `clean_incident`, `remediate_pen`, `pen_cleaning`, `remove_manure`); `send_to_processing` (markets, `M/A/E`); `sell_product`; `cull_livestock`; `process_livestock`; `rehome_livestock`; `manage_predation`; `get_herd_status` |
| Registration / availability predicate | `buy_livestock` reads the catalog `animals.animals` row for `broiler` and the species cap `2,500`; `manage_poultry` requires the herd `speciesId` ∈ `{layer, broiler}`; `manage_livestock` requires `state.livestock.length > 0`; `perform_species_chore` requires `detailKindFor(speciesId) === 'poultry'` for brooder/litter and accepts `mortality_pickup` for any registered species; `send_to_processing` requires positive head and a cleared `livestockSaleGate`; `sell_product` requires a positive lot |
| Handler | `buyLivestock`; `poultryToolEntries` → `registerPoultryCycle` / `setIncubatorEggs` / `placeChicks`; `performSpeciesChore`; `manageLivestock`; `send_to_processing` in `src/farmbench/tools/registry/markets.ts`; `sellLivestockProduct`; `cull_livestock`/`process_livestock`/`rehome_livestock` in `animal-care.ts`; `managePredation` |
| Engine mutation | `HerdState` (head, valueCents, daysSinceBirth, avgWeightKg, feedReserveKg, waterReserveL, healthPct); `PoultryBatchState` (phase, eggsSet, hatched, birdCount, placement stamps); `SpeciesDetailState` (litterConditionPct, brooderTempC, lastChore*); `HerdDiseaseState`; `herd.incident`; `herd.treatments`; `extendedSystems.processorSlotLedger`; `scheduled` processing receivable |
| Scheduler / Night caller | `runNightDomainPasses` in `src/farmbench/engine/labor-system.ts`: `advanceHatcheryNight`, `advanceLayerProgramNight`, `advanceSpeciesChoresNight`, `advanceHerdIncidentsNight`, `advancePredationNight`; `advanceHerdForTick` in `livestock-tick.ts` for `herdDiscipline`, `heatFactorForHerd`, `advanceHerdDisease`, `settleMortality`; `advanceDisposalCompounding` via `finance/lifecycle-night.ts` |
| Persisted state | All of the above are fields on `FarmState.livestock`, `FarmState.inventory`, `FarmState.scheduled`, `FarmState.extendedSystems` and the ledger; nothing lives only in a helper |
| Observation / alert | `poultryAlerts`, `poultryNextActions`, `speciesChoreAlerts`, `domainObservationAlerts` (`broiler:heat_window:<id>`), `herdDetailView` (`flock`, `litter`, `brooder`), `careStatus` |
| Recovery action | `manage_livestock action=microclimate` (brooder temp / airflow), `perform_species_chore` (brooder, litter, mortality pickup), `manage_livestock action=treat` (withdrawal), `manage_livestock action=water`/`feed`, `manage_livestock action=clean_incident`, `manage_predation action=dispose`, `manage_livestock action=depopulate` |
| Buyer / disposal gate | `livestockSaleGate` (maturity, withdrawal, quarantine, standstill, certificate, clinical-sick, deadstock); `meatChickenGrade`; `applyLateSaleDiscountCents`; `processorDeliveryAcceptance`; `processorDeliverySlots`; `lotConsumptionBlock` |
| Ledger / NAV settlement | `postLedgerEntry` in every path (`buyLivestock`, `pay` in poultry, `send_to_processing`, `cleanIncidentLivestock`); `removeHeadAndValue`; `livestockSaleBookValueEntries`; `computeNav`/`forcedLiquidationNav` |
| Exact source symbol | `buyLivestock` (`registry-livestock-sales.ts`), `poultryToolEntries` (`registry/poultry.ts`), `registerPoultryCycle`/`setIncubatorEggs`/`advanceHatcheryNight`/`placeChicks`/`advanceLayerProgramNight`/`poultryAlerts`/`poultryNextActions` (`poultry.ts`), `checkHousingCapacity`/`HOUSING_FULL` (`housing.ts`), `HERD_HOUSING_CAPS` (`livestock-constants.ts`), `BROILER_PHASES`/`broilerPhaseForAge` (`livestock-ration.ts`), `SPECIES_CHORES`/`registerSpeciesDetail`/`performSpeciesChore`/`advanceSpeciesChoresNight`/`speciesChoreAlerts` (`species-husbandry.ts`), `herdDiscipline` (`livestock-husbandry.ts`), `advanceHerdDisease` (`livestock-disease.ts`), `meatChickenGrade`/`processorDeliveryAcceptance`/`withProcessorSlotBooking`/`applyLateSaleDiscountCents` (`livestock-processing.ts`), `livestockSaleGate` (`livestock-sale-gate.ts`) |
| Evidence class | source-verified (committed-artifact: `animals.json` broiler + `facility_broiler_confinement_barn` rows) |

## Notes

- Opening `LIVESTOCK` in `src/farmbench/engine/scenario.ts` is only `H-001` (a layer
  flock); a broiler batch must be created through `buy_livestock` (direct stock, age 0)
  or through the opt-in hatchery (`registerPoultryCycle` → `setIncubatorEggs` →
  `advanceHatcheryNight` → `placeChicks`). Generated herd ids come from persisted
  state (e.g. `H-002`), batch ids are `BATCH-<herdId>-<year>-<day>-<n>`.
- `placeChicks` re-checks `HERD_HOUSING_CAPS[speciesId]` **and** the bound structure's
  headroom through `checkHousingCapacity`, so over-cap placement is refused
  (`HOUSING_FULL`).
- Every named failure class has a reachable path: breakdown (`manage_livestock
  action=microclimate/water` + `clean_incident`), misuse (feed a wrong-phase SKU,
  overstock), wrong configuration (caller `grade`/`avgWeightKg` ignored, housing cap),
  contamination (natural HPAI/enteric draw, litter, `manage_feed_safety`),
  fire/spill (`open_incident barn_fire|chemical_spill` → `seedHerdIncidentsFromEvents`),
  structural (`HOUSING_FULL`/`FENCE_DOWN` in `housing.ts`), safety
  (`assessTreatmentPrecision` + vet script).
- The `rehome_livestock` ownership-transfer outflow is reachable and is not gated by
  `livestockSaleGate` (F-03).
